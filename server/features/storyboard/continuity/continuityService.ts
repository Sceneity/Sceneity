import pool from '../../../config/db.js';
import storyboardRepository from '../repositories/storyboardRepository.js';
import shotRepository from '../repositories/shotRepository.js';
import bibleRepository from '../repositories/bibleRepository.js';
import { checkScreenDirection } from './rules/screenDirectionRule.js';
import { checkWardrobe } from './rules/wardrobeRule.js';
import { checkLighting } from './rules/lightingRule.js';
import { checkCharacter } from './rules/characterRule.js';
import { checkLocation } from './rules/locationRule.js';
import { checkDamageState } from './rules/damageStateRule.js';
import { checkPropContinuity } from './rules/propRule.js';
import { checkActionContinuity } from './rules/actionDiffRule.js';
import continuityFixer from './continuityFixer.js';

export class ContinuityService {
    async checkContinuity(storyboardId: any) {
        const storyboard = await storyboardRepository.getStoryboardById(storyboardId);
        if (!storyboard) throw new Error('Storyboard not found');

        const [characters, propsList] = await Promise.all([
            bibleRepository.listCharacters(storyboardId).catch(() => []),
            bibleRepository.listProps(storyboardId).catch(() => [])
        ]);

        const charactersMap: Record<string, any> = {};
        for (const c of characters) charactersMap[c.id] = c;

        const propsMap: Record<string, any> = {};
        for (const p of propsList) propsMap[p.id] = p;

        const detectedIssues: any[] = [];

        for (const scene of storyboard.scenes || []) {
            const shots = scene.shots || [];
            for (let i = 0; i < shots.length - 1; i++) {
                const shotA = shots[i];
                const shotB = shots[i + 1];

                const dirIssue = checkScreenDirection(shotA, shotB);
                if (dirIssue) detectedIssues.push({ ...dirIssue, scene_id: scene.id, shot_id: shotB.id });

                const wardIssue = checkWardrobe(shotA, shotB, charactersMap);
                if (wardIssue) detectedIssues.push({ ...wardIssue, scene_id: scene.id, shot_id: shotB.id });

                const lightIssue = checkLighting(shotA, shotB);
                if (lightIssue) detectedIssues.push({ ...lightIssue, scene_id: scene.id, shot_id: shotB.id });

                const charIssue = checkCharacter(shotA, shotB, charactersMap);
                if (charIssue) detectedIssues.push({ ...charIssue, scene_id: scene.id, shot_id: shotB.id });

                const locIssue = checkLocation(shotA, shotB);
                if (locIssue) detectedIssues.push({ ...locIssue, scene_id: scene.id, shot_id: shotB.id });

                const dmgIssue = checkDamageState(shotA, shotB, charactersMap);
                if (dmgIssue) detectedIssues.push({ ...dmgIssue, scene_id: scene.id, shot_id: shotB.id });

                const propIssue = checkPropContinuity(shotA, shotB, propsMap);
                if (propIssue) detectedIssues.push({ ...propIssue, scene_id: scene.id, shot_id: shotB.id });

                const actionIssue = checkActionContinuity(shotA, shotB);
                if (actionIssue) detectedIssues.push({ ...actionIssue, scene_id: scene.id, shot_id: shotB.id });
            }
        }

        // Store into continuity_issues table
        await pool.query('DELETE FROM continuity_issues WHERE storyboard_id = $1 AND resolved = false', [storyboardId]);

        const savedIssues: any[] = [];
        for (const iss of detectedIssues) {
            const res = await pool.query(`
                INSERT INTO continuity_issues (
                    storyboard_id, scene_id, shot_id, type, severity, message,
                    expected_value, actual_value, auto_fix_available, auto_fix_payload, resolved,
                    created_at, updated_at
                ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, false, NOW(), NOW())
                RETURNING *;
            `, [
                storyboardId,
                iss.scene_id,
                iss.shot_id,
                iss.type,
                iss.severity,
                iss.message,
                iss.expected_value || null,
                iss.actual_value || null,
                iss.auto_fix_available || false,
                JSON.stringify(iss.auto_fix_payload || {})
            ]);
            savedIssues.push(res.rows[0]);
        }

        // Compute continuity score: base 100, critical -15, high -10, medium -5
        let penalties = 0;
        for (const iss of savedIssues) {
            if (iss.severity === 'critical') penalties += 15;
            else if (iss.severity === 'high') penalties += 10;
            else penalties += 5;
        }
        const score = Math.max(0, 100 - penalties);

        return {
            storyboardId,
            score,
            totalIssues: savedIssues.length,
            issues: savedIssues,
            warningsCount: savedIssues.length
        };
    }

    async getIssues(storyboardId: any) {
        const res = await pool.query(
            'SELECT * FROM continuity_issues WHERE storyboard_id = $1 AND resolved = false ORDER BY created_at DESC',
            [storyboardId]
        );
        return res.rows;
    }

    async autoFixIssue(issueId: any) {
        const res = await pool.query('SELECT * FROM continuity_issues WHERE id = $1', [issueId]);
        const issue = res.rows[0];
        if (!issue) throw new Error('Continuity issue not found');

        const success = await continuityFixer.applyFix(issue);
        if (success) {
            await pool.query('UPDATE continuity_issues SET resolved = true, updated_at = NOW() WHERE id = $1', [issueId]);
        }
        return { success, issueId };
    }

    async autoFixAll(storyboardId: any) {
        const issues = await this.getIssues(storyboardId);
        let fixedCount = 0;
        for (const issue of issues) {
            if (issue.auto_fix_available) {
                const fixed = await continuityFixer.applyFix(issue);
                if (fixed) {
                    await pool.query('UPDATE continuity_issues SET resolved = true, updated_at = NOW() WHERE id = $1', [issue.id]);
                    fixedCount++;
                }
            }
        }
        // Re-audit after fixes
        const audit = await this.checkContinuity(storyboardId);
        return {
            storyboardId,
            fixedCount,
            audit
        };
    }

    async getFilmStateTimeline(storyboardId: any) {
        const storyboard = await storyboardRepository.getStoryboardById(storyboardId);
        if (!storyboard) throw new Error('Storyboard not found');

        const [characters, propsList, issues] = await Promise.all([
            bibleRepository.listCharacters(storyboardId).catch(() => []),
            bibleRepository.listProps(storyboardId).catch(() => []),
            this.getIssues(storyboardId).catch(() => [])
        ]);

        const issuesByShot: Record<string, any> = {};
        for (const iss of issues) {
            if (iss.shot_id) {
                if (!issuesByShot[iss.shot_id]) issuesByShot[iss.shot_id] = [];
                issuesByShot[iss.shot_id].push(iss);
            }
        }

        // Build character timeline tracks
        const characterTimelines = characters.map(char => {
            const track: any[] = [];
            for (const sc of storyboard.scenes || []) {
                for (const sh of sc.shots || []) {
                    const isPresent = sh.character_id === char.id ||
                        (Array.isArray(sh.character_ids) && sh.character_ids.includes(char.id)) ||
                        (sh.action || '').toLowerCase().includes(char.name.toLowerCase());

                    if (isPresent) {
                        track.push({
                            sceneId: sc.id,
                            sceneNumber: sc.scene_number,
                            shotId: sh.id,
                            shotNumber: sh.shot_number,
                            costumeVariant: sh.outfit_id || 'Primary Look',
                            damageState: sh.damage_state || 'pristine',
                            propsHeld: Array.isArray(sh.prop_ids) ? sh.prop_ids : [],
                            screenDirection: sh.screen_direction || 'center',
                            eyeline: sh.eye_direction || 'neutral',
                            issues: issuesByShot[sh.id] || []
                        });
                    }
                }
            }
            return {
                characterId: char.id,
                characterName: char.name,
                role: char.role,
                avatar: char.faceReference || char.face_reference || null,
                totalAppearances: track.length,
                track
            };
        });

        // Build prop timeline tracks
        const propTimelines = propsList.map(prop => {
            const track: any[] = [];
            for (const sc of storyboard.scenes || []) {
                for (const sh of sc.shots || []) {
                    const isHeld = (Array.isArray(sh.prop_ids) && sh.prop_ids.includes(prop.id)) ||
                        (sh.action || '').toLowerCase().includes(prop.name.toLowerCase());

                    if (isHeld) {
                        track.push({
                            sceneId: sc.id,
                            sceneNumber: sc.scene_number,
                            shotId: sh.id,
                            shotNumber: sh.shot_number,
                            heldByCharacterId: sh.character_id || null,
                            damageState: sh.metadata?.prop_damage || 'intact',
                            issues: issuesByShot[sh.id] || []
                        });
                    }
                }
            }
            return {
                propId: prop.id,
                propName: prop.name,
                category: prop.category,
                totalAppearances: track.length,
                track
            };
        });

        return {
            storyboardId,
            totalScenes: (storyboard.scenes || []).length,
            characterTimelines,
            propTimelines
        };
    }
}

export default new ContinuityService();
