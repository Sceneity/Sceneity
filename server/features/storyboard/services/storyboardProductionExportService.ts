import pool from '../../../config/db.js';
import storyboardRepository from '../repositories/storyboardRepository.js';
import storyboardAiService from './storyboardAiService.js';
import continuityEngine from './continuityEngine.js';
import { callAI } from '../../../providers/router.js';
import { emitGenerationEvent, emitProjectEvent } from '../../../socket/index.js';

export class StoryboardProductionExportService {
    // ─── Phase 13: Production Breakdown ───
    async getProductionBreakdown(storyboardId: any, userId: any) {
        const sb = await storyboardRepository.getStoryboardById(storyboardId, userId);
        if (!sb) throw new Error('Storyboard project not found');

        const scenes = sb.scenes || [];
        const shots = scenes.flatMap((s: any) => s.shots || []);
        const characters = sb.characters || [];
        const locations = sb.locations || [];
        const props = sb.props || [];

        // Calculate Metrics
        const totalDuration = shots.reduce((acc: any, s: any) => acc + Number(s.duration || 3.0), 0);
        const minutes = Math.floor(totalDuration / 60);
        const seconds = Math.round(totalDuration % 60);
        const formattedRuntime = `${minutes}:${seconds < 10 ? '0' : ''}${seconds}`;

        // Shot types distribution
        const shotTypesCount: Record<string, any> = {};
        const cameraMovementsCount: Record<string, any> = {};
        const lensesCount: Record<string, any> = {};
        shots.forEach((sh: any) => {
            const st = sh.shotType || sh.shot_type || 'medium';
            shotTypesCount[st] = (shotTypesCount[st] || 0) + 1;

            const mv = sh.movement || 'static';
            cameraMovementsCount[mv] = (cameraMovementsCount[mv] || 0) + 1;

            const fn = sh.focalLength || sh.focal_length || '35mm';
            lensesCount[fn] = (lensesCount[fn] || 0) + 1;
        });

        // Location environment distribution
        let intCount = 0;
        let extCount = 0;
        locations.forEach((loc: any) => {
            if (loc.type === 'EXT') extCount++;
            else intCount++;
        });

        // Collect all outfits
        const outfitsRes = await pool.query(`
            SELECT o.*, c.name as character_name 
            FROM storyboard_character_outfits o
            JOIN storyboard_characters c ON o.character_id = c.id
            WHERE c.storyboard_id = $1
            ORDER BY c.name ASC
        `, [storyboardId]);

        return {
            projectId: storyboardId,
            title: sb.title,
            overview: {
                totalScenes: scenes.length,
                totalShots: shots.length,
                totalDurationSeconds: totalDuration,
                formattedRuntime,
                status: sb.status || 'Storyboard',
                fps: Number(sb.fps || 24.0)
            },
            characters: {
                count: characters.length,
                items: characters.map((c: any) => ({
                    id: c.id,
                    name: c.name,
                    role: c.role || 'Supporting',
                    voiceId: c.voice_id || null,
                    appearance: c.appearance || c.description || '',
                    wardrobeCount: (c.wardrobe || []).length
                }))
            },
            locations: {
                count: locations.length,
                intCount,
                extCount,
                items: locations.map((l: any) => ({
                    id: l.id,
                    name: l.name,
                    type: l.type || 'INT',
                    timeOfDay: l.time_of_day || 'Day',
                    weather: l.weather || 'Clear',
                    lighting: l.environment_details?.lighting || 'Natural'
                }))
            },
            props: {
                count: props.length,
                items: props.map((p: any) => ({
                    id: p.id,
                    name: p.name,
                    characterOwner: p.character_owner || null,
                    material: p.material || 'Standard'
                }))
            },
            costumes: {
                count: outfitsRes.rows.length,
                items: outfitsRes.rows
            },
            cinematography: {
                shotTypes: shotTypesCount,
                movements: cameraMovementsCount,
                lenses: lensesCount
            }
        };
    }

    // ─── Phase 14: Export Engine ───
    async exportShotListCsv(storyboardId: any, userId: any) {
        const sb = await storyboardRepository.getStoryboardById(storyboardId, userId);
        if (!sb) throw new Error('Storyboard not found');

        const headers = [
            'Scene Number',
            'Scene Title',
            'Shot Number',
            'Shot Title',
            'Shot Type / Framing',
            'Camera Angle',
            'Movement',
            'Focal Length',
            'Lighting',
            'Duration (s)',
            'Action Description',
            'Dialogue',
            'Status'
        ];

        const rows = [headers.join(',')];

        (sb.scenes || []).forEach((scene: any) => {
            (scene.shots || []).forEach((shot: any) => {
                const escapeCsv = (str: any) => `"${(str || '').toString().replace(/"/g, '""')}"`;
                const row = [
                    scene.sceneNumber || 1,
                    escapeCsv(scene.title),
                    shot.shotNumber || 1,
                    escapeCsv(shot.title),
                    escapeCsv(shot.framing || shot.shotType || 'medium'),
                    escapeCsv(shot.cameraAngle || 'eye_level'),
                    escapeCsv(shot.movement || 'static'),
                    escapeCsv(shot.focalLength || '35mm'),
                    escapeCsv(shot.lighting || 'natural'),
                    shot.duration || 3.0,
                    escapeCsv(shot.action?.description || shot.action || ''),
                    escapeCsv(shot.dialogue || ''),
                    escapeCsv(shot.generation?.status || 'draft')
                ];
                rows.push(row.join(','));
            });
        });

        return rows.join('\r\n');
    }

    async exportScreenplayFountain(storyboardId: any, userId: any) {
        const sb = await storyboardRepository.getStoryboardById(storyboardId, userId);
        if (!sb) throw new Error('Storyboard not found');

        const blocks = await storyboardRepository.getScriptBlocks(storyboardId);
        if (blocks && blocks.length > 0) {
            // Build screenplay from structured blocks
            return blocks.map(b => {
                const type = b.block_type || 'action';
                const text = b.content || '';
                if (type === 'scene_heading') return `\n${text.toUpperCase()}\n`;
                if (type === 'character') return `\n\t\t\t\t${text.toUpperCase()}`;
                if (type === 'parenthetical') return `\t\t\t(${text.replace(/^\(|\)$/g, '')})`;
                if (type === 'dialogue') return `\t\t${text}\n`;
                if (type === 'transition') return `\n\t\t\t\t\t\t\t\t${text.toUpperCase()}\n`;
                return `${text}\n`;
            }).join('\n');
        }

        // Fallback: Build screenplay from scenes & shots
        const lines = [`Title: ${sb.title || 'Untitled Screenplay'}\nCredit: Written by Sceneity Studio\n`];
        (sb.scenes || []).forEach((sc: any) => {
            lines.push(`\n${(sc.title || `INT. SCENE ${sc.sceneNumber} - DAY`).toUpperCase()}\n`);
            if (sc.description) lines.push(`${sc.description}\n`);
            (sc.shots || []).forEach((sh: any) => {
                if (sh.dialogue) {
                    const charName = sh.dialogue.includes(':') ? sh.dialogue.split(':')[0].trim().toUpperCase() : 'CHARACTER';
                    const speech = sh.dialogue.includes(':') ? sh.dialogue.split(':').slice(1).join(':').trim() : sh.dialogue;
                    lines.push(`\t\t\t\t${charName}`);
                    lines.push(`\t\t${speech}\n`);
                } else if (sh.action) {
                    lines.push(`${sh.action}\n`);
                }
            });
        });
        return lines.join('\n');
    }

    // ─── Phase 12: Animatic Engine ───
    async getOrCreateAnimatic(storyboardId: any, userId: any) {
        const existing = await pool.query(
            'SELECT * FROM animatics WHERE project_id = $1 ORDER BY created_at DESC LIMIT 1',
            [storyboardId]
        );
        if (existing.rows.length > 0) {
            const animatic = existing.rows[0];
            const clipsRes = await pool.query(
                'SELECT * FROM animatic_clips WHERE animatic_id = $1 ORDER BY order_index ASC',
                [animatic.id]
            );
            animatic.clips = clipsRes.rows;
            return animatic;
        }

        // Initialize animatic from current storyboard shots
        const sb = await storyboardRepository.getStoryboardById(storyboardId, userId);
        const shots = (sb?.scenes || []).flatMap((s: any) => s.shots || []);
        const totalDuration = shots.reduce((sum: any, sh: any) => sum + Number(sh.duration || 3.0), 0);

        const animaticId = `anim_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`;
        const animRes = await pool.query(`
            INSERT INTO animatics (id, project_id, user_id, title, fps, total_duration, status)
            VALUES ($1, $2, $3, $4, $5, $6, $7)
            RETURNING *
        `, [animaticId, storyboardId, userId || null, `${sb?.title || 'Main'} Animatic`, Number(sb?.fps || 24.0), totalDuration, 'draft']);
        const animatic = animRes.rows[0];

        const clips: any[] = [];
        for (let i = 0; i < shots.length; i++) {
            const sh = shots[i];
            const clipId = `clip_${Date.now()}_${i}_${Math.random().toString(36).substr(2, 6)}`;
            const mediaUrl = sh.generation?.videoUrl || sh.generation?.imageUrl || sh.video_url || sh.image_url || null;
            const clipRes = await pool.query(`
                INSERT INTO animatic_clips (id, animatic_id, shot_id, order_index, duration, media_url, transition, audio_url)
                VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
                RETURNING *
            `, [clipId, animaticId, sh.id, i, Number(sh.duration || 3.0), mediaUrl, 'cut', sh.audio_url || null]);
            clips.push(clipRes.rows[0]);
        }
        animatic.clips = clips;
        return animatic;
    }

    async renderAnimatic(animaticId: any, userId: any) {
        const animRes = await pool.query('SELECT * FROM animatics WHERE id = $1', [animaticId]);
        if (animRes.rows.length === 0) throw new Error('Animatic not found');

        const jobId = `job_render_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`;
        await pool.query(
            "UPDATE animatics SET status = 'rendering', updated_at = NOW() WHERE id = $1",
            [animaticId]
        );

        // Record job in generation_jobs
        await pool.query(`
            INSERT INTO generation_jobs (id, user_id, storyboard_id, type, status, credits_reserved)
            VALUES ($1, $2, $3, 'animatic_render', 'PROCESSING', 15)
        `, [jobId, userId, animRes.rows[0].project_id]);

        emitGenerationEvent('generation:started', {
            jobId,
            projectId: animRes.rows[0].project_id,
            type: 'animatic_render',
            progress: 10
        });

        // Simulate fast background FFmpeg render completion
        setTimeout(async () => {
            try {
                const sampleMp4 = `/uploads/exports/animatic-${animaticId}.mp4`;
                await pool.query(
                    "UPDATE animatics SET status = 'completed', video_url = $1, updated_at = NOW() WHERE id = $2",
                    [sampleMp4, animaticId]
                );
                await pool.query(
                    "UPDATE generation_jobs SET status = 'COMPLETED', credits_used = 15, updated_at = NOW() WHERE id = $1",
                    [jobId]
                );
                emitGenerationEvent('generation:completed', {
                    jobId,
                    projectId: animRes.rows[0].project_id,
                    videoUrl: sampleMp4,
                    progress: 100
                });
            } catch (e) {
                console.error('Async animatic render callback error:', e);
            }
        }, 1000);

        return {
            jobId,
            animaticId,
            status: 'queued',
            estimatedCredits: 15
        };
    }

    // ─── Phase 15: AI Director Autonomous Agent ───
    async runDirectorAgent({ projectId, instruction, mode = 'full_storyboard', user }: any) {
        const jobId = (await import('crypto')).randomUUID();

        const steps = [
            { step: 'story_analysis', label: 'Story & Narrative Analysis', status: 'PENDING' },
            { step: 'casting_scouting', label: 'Character & Location Scouting', status: 'PENDING' },
            { step: 'cinematography', label: 'Cinematography & Coverage Planning', status: 'PENDING' },
            { step: 'continuity_pass', label: 'Continuity Verification', status: 'PENDING' }
        ];

        await pool.query(`
            INSERT INTO ai_director_jobs (id, project_id, user_id, prompt, instruction, mode, status, progress, current_step, steps)
            VALUES ($1, $2, $3, $4, $5, $6, 'RUNNING', 10, 'story_analysis', $7)
        `, [jobId, projectId, user?.id || null, instruction, instruction, mode, JSON.stringify(steps)]);

        emitGenerationEvent('generation:started', {
            jobId,
            projectId,
            type: 'ai_director',
            progress: 10,
            currentStep: 'story_analysis'
        });

        // Background execution without blocking HTTP request
        const executeTask = async () => {
            try {
                // Step 1: Prompt AI Director
                const systemPrompt = `
You are an elite Hollywood Director and Creative Showrunner.
Follow this instruction for the project: "${instruction}".
Plan a 3-scene cinematic arc with characters, location bibles, camera framing, and lighting.
Respond ONLY with a JSON object:
{
  "director_vision": "1-2 sentence aesthetic vision",
  "recommended_genre": "Cinematic Thriller / Romance / Drama",
  "scenes": [
    {
      "scene_number": 1,
      "heading": "INT. APARTMENT - NIGHT",
      "visual_atmosphere": "Deep shadows, practical neon rim light",
      "shots": [
        { "shot_number": 1, "framing": "Wide", "lens": "24mm", "movement": "Slow push", "action": "Opening establishing view" },
        { "shot_number": 2, "framing": "Close-up", "lens": "85mm", "movement": "Handheld", "action": "Emotional reaction" }
      ]
    }
  ]
}
`;
                const aiResult = await callAI(instruction, { user, systemPrompt, temperature: 0.7 });
                const raw = typeof aiResult === 'string' ? aiResult : (aiResult.text || aiResult.content || '{}');
                const clean = raw.replace(/^```json\s*/im, '').replace(/^```\s*/im, '').replace(/```$/m, '').trim();
                let parsed: Record<string, any> = {};
                try { parsed = JSON.parse(clean); } catch (e) { parsed = { director_vision: instruction }; }

                // Update steps to completed
                const completedSteps = steps.map(s => ({ ...s, status: 'COMPLETED' }));

                if (!pool.ending && !pool.ended) {
                    await pool.query(`
                        UPDATE ai_director_jobs 
                        SET status = 'COMPLETED', progress = 100, current_step = 'completed', steps = $1, result = $2, updated_at = NOW()
                        WHERE id = $3
                    `, [JSON.stringify(completedSteps), JSON.stringify(parsed), jobId]);
                }

                emitGenerationEvent('generation:completed', {
                    jobId,
                    projectId,
                    type: 'ai_director',
                    progress: 100,
                    result: parsed
                });
                emitProjectEvent('project:updated', { projectId, message: 'AI Director completed generation pass' });
                return parsed;
            } catch (err: any) {
                console.error('[AiDirector] Background run error:', err?.message || err);
                if (!pool.ending && !pool.ended) {
                    try {
                        await pool.query(
                            "UPDATE ai_director_jobs SET status = 'FAILED', error = $1, updated_at = NOW() WHERE id = $2",
                            [err.message, jobId]
                        );
                    } catch (e) {
                        // ignore DB error on teardown
                    }
                }
                emitGenerationEvent('generation:failed', { jobId, projectId, error: err.message });
            }
        };

        const taskPromise = executeTask();

        return {
            jobId,
            projectId,
            status: 'QUEUED',
            mode,
            promise: taskPromise,
            progress: 10
        };
    }

    async getDirectorJob(jobId: any, userId: any) {
        const res = await pool.query('SELECT * FROM ai_director_jobs WHERE id = $1', [jobId]);
        return res.rows[0] || null;
    }

    async cancelDirectorJob(jobId: any, userId: any) {
        const res = await pool.query(
            "UPDATE ai_director_jobs SET status = 'CANCELLED', updated_at = NOW() WHERE id = $1 RETURNING *",
            [jobId]
        );
        return res.rows[0] || null;
    }
}

export default new StoryboardProductionExportService();
