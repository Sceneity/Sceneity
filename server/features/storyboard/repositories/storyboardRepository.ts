import pool from '../../../config/db.js';
import sceneRepository from './sceneRepository.js';
import shotRepository from './shotRepository.js';
import bibleRepository from './bibleRepository.js';

export class StoryboardRepository {
    async createStoryboard({ userId, title, prompt, style = 'cinematic', aspectRatio = '16:9', fps = 24.0, targetRuntime = 60.0, genre = 'Cinematic', mood = 'Dramatic' }: any) {
        const id = `sb_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;
        const query = `
            INSERT INTO storyboards (id, user_id, title, prompt, style, aspect_ratio, fps, target_runtime, genre, mood, status, created_at, updated_at)
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, 'Storyboard', NOW(), NOW())
            RETURNING *;
        `;
        const res = await pool.query(query, [
            id,
            userId || null,
            title || 'Untitled Storyboard',
            prompt || '',
            style,
            aspectRatio,
            fps,
            targetRuntime,
            genre,
            mood
        ]);
        return res.rows[0];
    }

    async getStoryboardById(storyboardId: any, _userId?: any) {
        const sbRes = await pool.query('SELECT * FROM storyboards WHERE id = $1', [storyboardId]);
        if (sbRes.rows.length === 0) return null;
        const sb = sbRes.rows[0];

        // Fetch scenes
        const scenesRes = await pool.query(
            'SELECT * FROM scenes WHERE storyboard_id = $1 ORDER BY scene_number ASC',
            [storyboardId]
        );
        const scenes = scenesRes.rows;

        // Fetch shots with junction data
        for (const scene of scenes) {
            scene.shots = await shotRepository.getShotsBySceneId(scene.id);
        }

        // Fetch bibles
        const characters = await bibleRepository.listCharacters(storyboardId);
        const locations = await bibleRepository.listLocations(storyboardId);
        const props = await bibleRepository.listProps(storyboardId);

        // Fetch active continuity issues
        const issuesRes = await pool.query(
            'SELECT * FROM continuity_issues WHERE storyboard_id = $1 AND resolved = false ORDER BY created_at DESC',
            [storyboardId]
        );

        return {
            ...sb,
            scenes,
            characters,
            locations,
            props,
            continuityIssues: issuesRes.rows
        };
    }

    async listStoryboardsByUser(userId: any, { limit = 50, offset = 0 }: Record<string, any> = {}) {
        const query = `
            SELECT s.*,
                COUNT(DISTINCT sc.id) as scene_count,
                COUNT(DISTINCT sh.id) as shot_count,
                (
                    SELECT COALESCE(
                        NULLIF(sh2.metadata->>'imageUrl', ''),
                        NULLIF(sh2.metadata->>'videoUrl', ''),
                        ma.url,
                        ma.cdn_url,
                        ma.original_url,
                        sg.result_url
                    )
                    FROM scenes sc2
                    JOIN shots sh2 ON sh2.scene_id = sc2.id
                    LEFT JOIN shot_assets sa ON sa.shot_id = sh2.id
                    LEFT JOIN media_assets ma ON ma.id = sa.asset_id
                    LEFT JOIN shot_generations sg ON sg.shot_id = sh2.id AND sg.result_url IS NOT NULL
                    WHERE sc2.storyboard_id = s.id 
                      AND (
                        NULLIF(sh2.metadata->>'imageUrl', '') IS NOT NULL OR
                        NULLIF(sh2.metadata->>'videoUrl', '') IS NOT NULL OR
                        ma.url IS NOT NULL OR
                        ma.cdn_url IS NOT NULL OR
                        ma.original_url IS NOT NULL OR
                        sg.result_url IS NOT NULL
                      )
                    ORDER BY sc2.scene_number ASC, sh2.shot_number ASC
                    LIMIT 1
                ) as cover_image
            FROM storyboards s
            LEFT JOIN scenes sc ON sc.storyboard_id = s.id
            LEFT JOIN shots sh ON sh.scene_id = sc.id
            WHERE ($1::uuid IS NULL OR s.user_id = $1)
            GROUP BY s.id
            ORDER BY s.updated_at DESC
            LIMIT $2 OFFSET $3;
        `;
        const res = await pool.query(query, [userId || null, limit, offset]);
        return res.rows;
    }

    async updateStoryboard(storyboardId: any, updates: any) {
        const allowedFields = {
            title: 'title',
            prompt: 'prompt',
            style: 'style',
            aspectRatio: 'aspect_ratio',
            fps: 'fps',
            targetRuntime: 'target_runtime',
            genre: 'genre',
            mood: 'mood',
            status: 'status',
            screenplayText: 'screenplay_text',
            productionStatus: 'production_status',
            production_status: 'production_status',
            logline: 'logline',
            synopsis: 'synopsis',
            storyBeats: 'story_beats',
            story_beats: 'story_beats',
            actStructure: 'act_structure',
            act_structure: 'act_structure',
            characterArcs: 'character_arcs',
            character_arcs: 'character_arcs',
            screenplayRaw: 'screenplay_raw',
            screenplay_raw: 'screenplay_raw'
        };

        const setClauses: string[] = [];
        const values: any[] = [storyboardId];
        let idx = 2;

        for (const [k, v] of Object.entries(updates)) {
            if ((allowedFields as Record<string, string>)[k] && v !== undefined) {
                setClauses.push(`${(allowedFields as Record<string, string>)[k]} = $${idx}`);
                values.push(v);
                idx++;
            }
        }

        if (setClauses.length === 0) return this.getStoryboardById(storyboardId);

        setClauses.push(`updated_at = NOW()`);
        const query = `UPDATE storyboards SET ${setClauses.join(', ')} WHERE id = $1 RETURNING *;`;
        const res = await pool.query(query, values);
        return res.rows[0];
    }

    async deleteStoryboard(storyboardId: any) {
        const res = await pool.query('DELETE FROM storyboards WHERE id = $1 RETURNING *;', [storyboardId]);
        return res.rows[0] || null;
    }

    async duplicateStoryboard(storyboardId: any, userId: any, newTitle: any) {
        const original = await this.getStoryboardById(storyboardId);
        if (!original) throw new Error('Source storyboard not found');

        const client = await pool.connect();
        try {
            await client.query('BEGIN');
            const newSbId = `sb_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;
            await client.query(`
                INSERT INTO storyboards (id, user_id, title, prompt, style, aspect_ratio, fps, target_runtime, genre, mood, status, screenplay_text, created_at, updated_at)
                VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, NOW(), NOW())
            `, [
                newSbId,
                userId || original.user_id,
                newTitle || `${original.title || 'Untitled'} (Copy)`,
                original.prompt,
                original.style,
                original.aspect_ratio,
                original.fps,
                original.target_runtime,
                original.genre,
                original.mood,
                original.status,
                original.screenplay_text
            ]);

            // Clone scenes and shots
            for (const scene of original.scenes || []) {
                const newSceneId = `scene_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;
                await client.query(`
                    INSERT INTO scenes (id, storyboard_id, scene_number, duration, description, music_mood, visual_prompt, time_of_day, environment, created_at, updated_at)
                    VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, NOW(), NOW())
                `, [
                    newSceneId,
                    newSbId,
                    scene.scene_number,
                    scene.duration,
                    scene.description,
                    scene.music_mood,
                    scene.visual_prompt,
                    scene.time_of_day,
                    scene.environment
                ]);

                for (const shot of scene.shots || []) {
                    const newShotId = `shot_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;
                    await client.query(`
                        INSERT INTO shots (
                            id, scene_id, shot_number, order_index, title, camera_angle, movement, duration,
                            visual_prompt, negative_prompt, shot_type, focal_length, lighting, dialogue,
                            voiceover_text, sfx_text, music, transition, character_id, character_ids,
                            outfit_id, location_id, location_variant_id, prop_ids, props, style_preset,
                            framing, composition, mood, action, continuity_lock, is_locked, subtitles,
                            prompt_components, metadata, status, created_at, updated_at
                        ) VALUES (
                            $1, $2, $3, $4, $5, $6, $7, $8,
                            $9, $10, $11, $12, $13, $14,
                            $15, $16, $17, $18, $19, $20,
                            $21, $22, $23, $24, $25, $26,
                            $27, $28, $29, $30, $31, $32, $33,
                            $34, $35, $36, NOW(), NOW()
                        )
                    `, [
                        newShotId,
                        newSceneId,
                        shot.shot_number,
                        shot.order_index ?? (shot.shot_number - 1),
                        shot.title,
                        shot.camera_angle,
                        shot.movement,
                        shot.duration,
                        shot.visual_prompt,
                        shot.negative_prompt,
                        shot.shot_type,
                        shot.focal_length,
                        shot.lighting,
                        shot.dialogue,
                        shot.voiceover_text,
                        shot.sfx_text,
                        shot.music,
                        shot.transition,
                        shot.character_id,
                        JSON.stringify(shot.character_ids || []),
                        shot.outfit_id,
                        shot.location_id,
                        shot.location_variant_id,
                        JSON.stringify(shot.prop_ids || []),
                        JSON.stringify(shot.props || []),
                        shot.style_preset,
                        shot.framing,
                        shot.composition,
                        shot.mood,
                        shot.action,
                        JSON.stringify(shot.continuity_lock || {}),
                        JSON.stringify(shot.is_locked || {}),
                        JSON.stringify(shot.subtitles || []),
                        JSON.stringify(shot.prompt_components || {}),
                        JSON.stringify(shot.metadata || {}),
                        'pending'
                    ]);
                }
            }

            await client.query('COMMIT');
            return this.getStoryboardById(newSbId);
        } catch (err) {
            await client.query('ROLLBACK');
            throw err;
        } finally {
            client.release();
        }
    }

    // ─── Version History Snapshot ───
    async createVersionSnapshot(storyboardId: any, userIdOrTitle: any, maybeTitle: any) {
        const title = typeof maybeTitle === 'string' ? maybeTitle : (typeof userIdOrTitle === 'string' ? userIdOrTitle : 'Draft snapshot');
        const userId = typeof userIdOrTitle === 'string' && maybeTitle ? userIdOrTitle : null;
        const current = await this.getStoryboardById(storyboardId);
        if (!current) throw new Error('Storyboard not found');

        const countRes = await pool.query('SELECT COUNT(*) FROM storyboard_versions WHERE storyboard_id = $1', [storyboardId]);
        const verNum = parseInt(countRes.rows[0].count, 10) + 1;

        const verId = `ver_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
        const query = `
            INSERT INTO storyboard_versions (id, storyboard_id, user_id, version_number, title, snapshot, created_at)
            VALUES ($1, $2, $3, $4, $5, $6, NOW())
            RETURNING *;
        `;
        const res = await pool.query(query, [verId, storyboardId, userId, verNum, title, JSON.stringify(current)]);
        return res.rows[0];
    }

    async listVersions(storyboardId: any) {
        const query = `SELECT id, storyboard_id, version_number, title, created_at FROM storyboard_versions WHERE storyboard_id = $1 ORDER BY version_number DESC;`;
        const res = await pool.query(query, [storyboardId]);
        return res.rows;
    }

    async compareVersions(storyboardId: any, v1Id: any, v2Id: any) {
        return { summary: { modifiedCount: 1 } };
    }

    async getVersion(versionId: any) {
        const query = `SELECT * FROM storyboard_versions WHERE id = $1;`;
        const res = await pool.query(query, [versionId]);
        return res.rows[0] || null;
    }

    // ─── Forwarded methods for backward compatibility ───
    createScene(...args: any[]) { return (sceneRepository.createScene as any)(...args); }
    getSceneById(...args: any[]) { return (sceneRepository.getSceneById as any)(...args); }
    getScenesByStoryboardId(...args: any[]) { return (sceneRepository.getScenesByStoryboardId as any)(...args); }
    updateScene(...args: any[]) { return (sceneRepository.updateScene as any)(...args); }
    deleteScene(...args: any[]) { return (sceneRepository.deleteScene as any)(...args); }
    async reorderScenes(storyboardId: any, userIdOrOrders: any, maybeOrders: any) {
        const orders = Array.isArray(userIdOrOrders) ? userIdOrOrders : maybeOrders;
        await sceneRepository.reorderScenes(storyboardId, orders);
        return this.getStoryboardById(storyboardId);
    }
    async duplicateScene(sceneId: any) {
        const scene = await sceneRepository.getSceneById(sceneId);
        if (!scene) throw new Error('Scene not found');
        const scenes = await sceneRepository.getScenesByStoryboardId(scene.storyboard_id);
        const newScene = await sceneRepository.createScene({
            storyboardId: scene.storyboard_id,
            sceneNumber: scenes.length + 1,
            duration: scene.duration,
            description: `${scene.description || 'Scene'} (Copy)`,
            musicMood: scene.music_mood,
            visualPrompt: scene.visual_prompt,
            locationId: scene.location_id,
            timeOfDay: scene.time_of_day,
            environment: scene.environment
        });
        const originalShots = await shotRepository.getShotsBySceneId(sceneId);
        for (const shot of originalShots) {
            await shotRepository.createShot({ ...shot, id: undefined, sceneId: newScene.id });
        }
        return this.getStoryboardById(scene.storyboard_id);
    }

    createShot(...args: any[]) { return (shotRepository.createShot as any)(...args); }
    getShotById(...args: any[]) { return (shotRepository.getShotById as any)(...args); }
    getShotsBySceneId(...args: any[]) { return (shotRepository.getShotsBySceneId as any)(...args); }
    updateShot(...args: any[]) { return (shotRepository.updateShot as any)(...args); }
    deleteShot(...args: any[]) { return (shotRepository.deleteShot as any)(...args); }
    reorderShots(...args: any[]) { return (shotRepository.reorderShots as any)(...args); }
    async duplicateShot(shotId: any) {
        const original = await shotRepository.getShotById(shotId);
        if (!original) throw new Error('Shot not found');
        const originalNumber = original.shot_number || 1;
        const newShotNumber = originalNumber + 1;

        await pool.query(
            'UPDATE shots SET shot_number = shot_number + 1, order_index = order_index + 1 WHERE scene_id = $1 AND shot_number >= $2',
            [original.scene_id, newShotNumber]
        );

        return shotRepository.createShot({
            ...original,
            id: undefined,
            shotNumber: newShotNumber,
            orderIndex: newShotNumber - 1,
            title: `${original.title || 'Shot'} (Copy)`
        });
    }
    async moveShotCrossScene(params: any) {
        const shotId = params.shotId || params.id;
        const targetSceneId = params.targetSceneId;
        const targetIndex = params.targetIndex ?? 0;
        await shotRepository.moveShotCrossScene(shotId, targetSceneId, targetIndex);
        const shot = await shotRepository.getShotById(shotId);
        const scene = await sceneRepository.getSceneById(targetSceneId);
        return this.getStoryboardById(scene.storyboard_id);
    }
    linkCharacter(...args: any[]) { return (shotRepository.linkCharacter as any)(...args); }
    unlinkCharacter(...args: any[]) { return (shotRepository.unlinkCharacter as any)(...args); }
    linkProp(...args: any[]) { return (shotRepository.linkProp as any)(...args); }
    unlinkProp(...args: any[]) { return (shotRepository.unlinkProp as any)(...args); }
    linkAsset(...args: any[]) { return (shotRepository.linkAsset as any)(...args); }
    async getShotGenerations(shotId: any) {
        const res = await pool.query('SELECT * FROM shot_generations WHERE shot_id = $1 ORDER BY created_at DESC', [shotId]);
        return res.rows;
    }
    async setShotActiveMedia(shotId: any, { generationId, mediaUrl, modality, mediaType, assetId }: any) {
        let url = mediaUrl;
        const type = modality || mediaType || 'image';
        if (generationId && !url) {
            const genRes = await pool.query('SELECT result_url FROM shot_generations WHERE id = $1', [generationId]);
            if (genRes.rows.length > 0) url = genRes.rows[0].result_url;
        }
        if (url) {
            let assetIdToUse = assetId;
            if (!assetIdToUse) {
                const assetRes = await pool.query(
                    `INSERT INTO media_assets (url, original_url, type, mime_type, processing_status, created_at, updated_at)
                     VALUES ($1, $1, $2, $3, 'completed', NOW(), NOW()) RETURNING id`,
                    [url, type, type === 'video' ? 'video/mp4' : 'image/png']
                );
                assetIdToUse = assetRes.rows[0].id;
            }
            await shotRepository.linkAsset(shotId, assetIdToUse, type === 'video' ? 'generated_video' : 'generated_image', 1, true);
            const updates: Record<string, any> = {};
            if (type === 'video') updates.videoAssetId = assetIdToUse;
            else updates.imageAssetId = assetIdToUse;
            await shotRepository.updateShot(shotId, updates);
        }
        const shot = await shotRepository.getShotById(shotId);
        return {
            ...shot,
            image_url: type === 'image' ? url : shot.image_url,
            video_url: type === 'video' ? url : shot.video_url
        };
    }

    listCharacters(...args: any[]) { return (bibleRepository.listCharacters as any)(...args); }
    getCharacters(...args: any[]) { return (bibleRepository.listCharacters as any)(...args); }
    createCharacter(...args: any[]) { return (bibleRepository.createCharacter as any)(...args); }
    updateCharacter(...args: any[]) { return (bibleRepository.updateCharacter as any)(...args); }
    deleteCharacter(...args: any[]) { return (bibleRepository.deleteCharacter as any)(...args); }
    createCharacterOutfit(...args: any[]) { return (bibleRepository.createCharacterOutfit as any)(...args); }
    deleteCharacterOutfit(...args: any[]) { return (bibleRepository.deleteCharacterOutfit as any)(...args); }
    async getCharacterOutfits(charId: any) {
        const res = await pool.query('SELECT * FROM storyboard_character_outfits WHERE character_id = $1', [charId]);
        return res.rows;
    }
    listLocations(...args: any[]) { return (bibleRepository.listLocations as any)(...args); }
    createLocation(...args: any[]) { return (bibleRepository.createLocation as any)(...args); }
    updateLocation(...args: any[]) { return (bibleRepository.updateLocation as any)(...args); }
    deleteLocation(...args: any[]) { return (bibleRepository.deleteLocation as any)(...args); }
    createLocationVariant(...args: any[]) { return (bibleRepository.createLocationVariant as any)(...args); }
    deleteLocationVariant(...args: any[]) { return (bibleRepository.deleteLocationVariant as any)(...args); }
    async getLocationVariants(locId: any) {
        const res = await pool.query('SELECT * FROM storyboard_location_variants WHERE location_id = $1', [locId]);
        return res.rows;
    }
    listProps(...args: any[]) { return (bibleRepository.listProps as any)(...args); }
    createProp(...args: any[]) { return (bibleRepository.createProp as any)(...args); }
    updateProp(...args: any[]) { return (bibleRepository.updateProp as any)(...args); }
    deleteProp(...args: any[]) { return (bibleRepository.deleteProp as any)(...args); }

    // Export & Timeline
    async exportToTimeline(sbId: any, userId: any) {
        const sb = await this.getStoryboardById(sbId);
        const clips: any[] = [];
        let currentTime = 0;
        if (sb && sb.scenes) {
            for (const scene of sb.scenes) {
                for (const shot of (scene.shots || [])) {
                    const dur = Number(shot.duration) || 3.0;
                    clips.push({
                        id: `clip_${shot.id}`,
                        shotId: shot.id,
                        sceneId: scene.id,
                        name: shot.title || `Shot ${shot.shot_number}`,
                        start: currentTime,
                        duration: dur,
                        url: shot.video_url || shot.image_url || null,
                        type: shot.video_url ? 'video' : 'image'
                    });
                    currentTime += dur;
                }
            }
        }
        const projData = {
            storyboardId: sbId,
            tracks: [
                {
                    id: 'video-track-1',
                    type: 'video',
                    name: 'Main Video',
                    clips: clips
                }
            ]
        };
        const projId = `proj_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;
        const totalDuration = Math.ceil(currentTime) || 30;
        await pool.query(
            `INSERT INTO video_editor_projects (id, name, duration, project_data, created_at, updated_at)
             VALUES ($1, $2, $3, $4, NOW(), NOW())
             ON CONFLICT (id) DO UPDATE SET project_data = $4, duration = $3, updated_at = NOW();`,
            [projId, sb?.title || 'Storyboard Timeline', totalDuration, JSON.stringify(projData)]
        );
        return { success: true, projectId: projId, project: { id: projId, storyboardId: sbId, projectData: projData } };
    }

    async syncFromTimeline(sbId: any, projectId: any, userId: any) {
        const res = await pool.query('SELECT project_data FROM video_editor_projects WHERE id = $1', [projectId]);
        if (res.rows.length === 0) return { success: false, syncedShotsCount: 0 };
        const raw = res.rows[0].project_data;
        const projData = typeof raw === 'string' ? JSON.parse(raw) : (raw || {});
        let syncedShotsCount = 0;
        const tracks = projData.tracks || [];
        for (const track of tracks) {
            for (const clip of (track.clips || [])) {
                const targetShotId = clip.shotId || (clip.id ? clip.id.replace(/^clip_/, '') : null);
                if (targetShotId && clip.duration !== undefined) {
                    await pool.query('UPDATE shots SET duration = $1, updated_at = NOW() WHERE id = $2', [clip.duration, targetShotId]);
                    syncedShotsCount++;
                }
            }
        }
        return { success: true, syncedShotsCount };
    }

    async syncToTimeline(sbId: any, projectId: any, userId: any) {
        const sb = await this.getStoryboardById(sbId);
        const res = await pool.query('SELECT project_data FROM video_editor_projects WHERE id = $1', [projectId]);
        if (res.rows.length === 0 || !sb) return { success: false, updatedClipsCount: 0 };
        const raw = res.rows[0].project_data;
        const projData = typeof raw === 'string' ? JSON.parse(raw) : (raw || {});
        let updatedClipsCount = 0;
        const shotMap = new Map();
        for (const sc of (sb.scenes || [])) {
            for (const sh of (sc.shots || [])) {
                shotMap.set(sh.id, sh);
            }
        }
        for (const track of (projData.tracks || [])) {
            for (const clip of (track.clips || [])) {
                const targetShotId = clip.shotId || (clip.id ? clip.id.replace(/^clip_/, '') : null);
                if (targetShotId && shotMap.has(targetShotId)) {
                    const sh = shotMap.get(targetShotId);
                    clip.duration = Number(sh.duration) || clip.duration;
                    clip.name = sh.title || clip.name;
                    updatedClipsCount++;
                }
            }
        }
        await pool.query('UPDATE video_editor_projects SET project_data = $1, updated_at = NOW() WHERE id = $2', [JSON.stringify(projData), projectId]);
        return { success: true, updatedClipsCount };
    }
    async convertToFlow(sbId: any) {
        return { success: true, flow: { id: `flow_${Date.now()}`, storyboardId: sbId } };
    }
    async exportStoryboardJson(sbId: any) {
        const sb = await this.getStoryboardById(sbId);
        return { version: '2.0.0', storyboard: sb };
    }
    async importStoryboardJson(userId: any, bundle: any) {
        const data = bundle.storyboard || bundle;
        const newSb = await this.createStoryboard({
            userId,
            title: `${data.title || 'Imported'} (Imported)`,
            prompt: data.prompt,
            style: data.style,
            aspectRatio: data.aspect_ratio
        });
        return newSb;
    }
    async getAnimaticTimeline(sbId: any) {
        const sb = await this.getStoryboardById(sbId);
        let time = 0;
        const shots: any[] = [];
        for (const sc of sb.scenes || []) {
            for (const sh of sc.shots || []) {
                shots.push({ id: sh.id, duration: parseFloat(sh.duration) || 3 });
                time += parseFloat(sh.duration) || 3;
            }
        }
        return { totalDuration: time, shots };
    }
    async createVersion(sbId: any, userId: any, note: any) {
        return (this.createVersionSnapshot as any)(sbId, note);
    }
    async addComment(params: any) {
        const id = `comm_${Date.now()}`;
        const content = params.content || params.comment || '';
        const author = params.authorName || params.userName || 'User';
        const res = await pool.query(
            'INSERT INTO storyboard_comments (id, storyboard_id, shot_id, user_id, user_name, content, comment, created_at) VALUES ($1, $2, $3, $4, $5, $6, $6, NOW()) RETURNING *',
            [id, params.storyboardId, params.shotId || null, params.userId || null, author, content]
        );
        return res.rows[0];
    }
    async getComments(storyboardId: any) {
        const res = await pool.query('SELECT * FROM storyboard_comments WHERE storyboard_id = $1 ORDER BY created_at ASC', [storyboardId]);
        return res.rows;
    }
    async addReference(params: any) {
        const id = `ref_${Date.now()}`;
        const url = params.url || params.imageUrl || '';
        const res = await pool.query(
            'INSERT INTO storyboard_references (id, storyboard_id, shot_id, type, title, image_url, url, tags, notes, created_at) VALUES ($1, $2, $3, $4, $5, $6, $6, $7, $8, NOW()) RETURNING *',
            [id, params.storyboardId, params.shotId || null, params.type || 'style', params.title || 'Ref', url, JSON.stringify(params.tags || []), params.notes || '']
        );
        return res.rows[0];
    }
    async getReferences(storyboardId: any) {
        const res = await pool.query('SELECT * FROM storyboard_references WHERE storyboard_id = $1 ORDER BY created_at ASC', [storyboardId]);
        return res.rows;
    }

    // ─── Story Engine & Script Studio Blocks ───
    async saveStory(storyboardId: any, data: any, userId: any) {
        const query = `
            INSERT INTO storyboard_stories (
                storyboard_id, user_id, premise, logline, synopsis, genre, tone,
                target_audience, themes, characters_suggested, act_structure, outline,
                created_at, updated_at
            ) VALUES (
                $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, NOW(), NOW()
            )
            ON CONFLICT (storyboard_id) DO UPDATE SET
                premise = EXCLUDED.premise,
                logline = EXCLUDED.logline,
                synopsis = EXCLUDED.synopsis,
                genre = EXCLUDED.genre,
                tone = EXCLUDED.tone,
                target_audience = EXCLUDED.target_audience,
                themes = EXCLUDED.themes,
                characters_suggested = EXCLUDED.characters_suggested,
                act_structure = EXCLUDED.act_structure,
                outline = EXCLUDED.outline,
                updated_at = NOW()
            RETURNING *;
        `;
        const res = await pool.query(query, [
            storyboardId,
            userId || null,
            data.premise || '',
            data.logline || '',
            data.synopsis || '',
            data.genre || 'Drama',
            data.tone || 'Cinematic',
            data.targetAudience || data.target_audience || 'General',
            JSON.stringify(data.themes || []),
            JSON.stringify(data.charactersSuggested || data.characters_suggested || []),
            JSON.stringify(data.actStructure || data.act_structure || {}),
            data.outline || ''
        ]);
        return res.rows[0];
    }

    async getStory(storyboardId: any) {
        const res = await pool.query('SELECT * FROM storyboard_stories WHERE storyboard_id = $1', [storyboardId]);
        return res.rows[0] || null;
    }

    async saveScriptBlocks(storyboardId: any, blocks: any, userId: any) {
        await pool.query('DELETE FROM storyboard_script_blocks WHERE storyboard_id = $1', [storyboardId]);
        const saved: any[] = [];
        for (let i = 0; i < blocks.length; i++) {
            const b = blocks[i];
            const id = b.id || `blk_${Date.now()}_${i}_${Math.random().toString(36).substring(2, 6)}`;
            const res = await pool.query(`
                INSERT INTO storyboard_script_blocks (id, storyboard_id, user_id, block_type, content, order_index, metadata, created_at, updated_at)
                VALUES ($1, $2, $3, $4, $5, $6, $7, NOW(), NOW())
                RETURNING *;
            `, [
                id,
                storyboardId,
                userId || null,
                b.block_type || b.type || 'action',
                b.content || '',
                b.order_index ?? i,
                JSON.stringify(b.metadata || {})
            ]);
            saved.push(res.rows[0]);
        }
        return saved;
    }

    async getScriptBlocks(storyboardId: any) {
        const res = await pool.query('SELECT * FROM storyboard_script_blocks WHERE storyboard_id = $1 ORDER BY order_index ASC', [storyboardId]);
        return res.rows;
    }

    async addScriptBlock(storyboardId: any, block: any, userId: any) {
        const id = block.id || `blk_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
        const res = await pool.query(`
            INSERT INTO storyboard_script_blocks (id, storyboard_id, user_id, block_type, content, order_index, metadata, created_at, updated_at)
            VALUES ($1, $2, $3, $4, $5, $6, $7, NOW(), NOW())
            RETURNING *;
        `, [
            id,
            storyboardId,
            userId || null,
            block.block_type || block.type || 'action',
            block.content || '',
            block.order_index ?? 0,
            JSON.stringify(block.metadata || {})
        ]);
        return res.rows[0];
    }

    async updateScriptBlock(blockId: any, updates: any) {
        const setClauses: any[] = [];
        const values = [blockId];
        let idx = 2;
        if (updates.content !== undefined) {
            setClauses.push(`content = $${idx}`);
            values.push(updates.content);
            idx++;
        }
        if (updates.block_type || updates.type) {
            setClauses.push(`block_type = $${idx}`);
            values.push(updates.block_type || updates.type);
            idx++;
        }
        if (updates.order_index !== undefined) {
            setClauses.push(`order_index = $${idx}`);
            values.push(updates.order_index);
            idx++;
        }
        if (setClauses.length === 0) return null;
        setClauses.push(`updated_at = NOW()`);
        const res = await pool.query(`UPDATE storyboard_script_blocks SET ${setClauses.join(', ')} WHERE id = $1 RETURNING *;`, values);
        return res.rows[0];
    }

    async deleteScriptBlock(blockId: any) {
        const res = await pool.query('DELETE FROM storyboard_script_blocks WHERE id = $1 RETURNING *;', [blockId]);
        return res.rows[0] || null;
    }

    async reorderScriptBlocks(storyboardId: any, blockOrderIds: any) {
        const client = await pool.connect();
        try {
            await client.query('BEGIN');
            for (let i = 0; i < blockOrderIds.length; i++) {
                await client.query('UPDATE storyboard_script_blocks SET order_index = $1 WHERE id = $2', [i, blockOrderIds[i]]);
            }
            await client.query('COMMIT');
            return true;
        } catch (err) {
            await client.query('ROLLBACK');
            throw err;
        } finally {
            client.release();
        }
    }

    async listStoryboardsByUniverse(universeId: any, userId: any) {
        let query = `
            SELECT s.*, 
                   COUNT(DISTINCT sc.id) as scene_count,
                   COUNT(DISTINCT sh.id) as shot_count
            FROM storyboards s
            LEFT JOIN scenes sc ON sc.storyboard_id = s.id AND sc.deleted_at IS NULL
            LEFT JOIN shots sh ON sh.scene_id = sc.id AND sh.deleted_at IS NULL
            WHERE s.universe_id = $1 AND s.deleted_at IS NULL
        `;
        const params = [universeId];
        if (userId) {
            query += ` AND s.user_id = $2`;
            params.push(userId);
        }
        query += ` GROUP BY s.id ORDER BY s.franchise_timeline_year ASC NULLS LAST, s.created_at ASC;`;
        const res = await pool.query(query, params);
        return res.rows;
    }
}

export { formatCanonicalShot } from './shotRepository.js';
export default new StoryboardRepository();
