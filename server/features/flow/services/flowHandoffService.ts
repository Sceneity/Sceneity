import crypto from 'crypto';
import pool from '../../../config/db.js';
import flowRepository from '../repositories/flowRepository.js';
import { executeFlowRun } from './flowExecutionService.js';
import { videoTimelineService } from '../../video-editor/timeline.js';

let tablesChecked = false;

async function ensureHandoffTables() {
    if (tablesChecked) return;
    try {
        await pool.query(`
            CREATE TABLE IF NOT EXISTS video_projects (
                id VARCHAR(64) PRIMARY KEY,
                user_id UUID,
                title VARCHAR(255) NOT NULL,
                width INT DEFAULT 1920,
                height INT DEFAULT 1080,
                fps INT DEFAULT 30,
                duration NUMERIC DEFAULT 0,
                metadata JSONB DEFAULT '{}'::jsonb,
                created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
                updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
            );

            CREATE TABLE IF NOT EXISTS video_tracks (
                id VARCHAR(64) PRIMARY KEY,
                project_id VARCHAR(64) REFERENCES video_projects(id) ON DELETE CASCADE,
                type VARCHAR(50) NOT NULL,
                name VARCHAR(100),
                track_order INT DEFAULT 0,
                created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
            );

            CREATE TABLE IF NOT EXISTS video_clips (
                id VARCHAR(64) PRIMARY KEY,
                track_id VARCHAR(64) REFERENCES video_tracks(id) ON DELETE CASCADE,
                asset_id VARCHAR(255),
                start_time NUMERIC DEFAULT 0,
                end_time NUMERIC DEFAULT 0,
                trim_in NUMERIC DEFAULT 0,
                trim_out NUMERIC DEFAULT 0,
                metadata JSONB DEFAULT '{}'::jsonb,
                created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
            );

            CREATE TABLE IF NOT EXISTS storyboards (
                id VARCHAR(64) PRIMARY KEY,
                user_id UUID,
                title VARCHAR(255) NOT NULL,
                prompt TEXT,
                style VARCHAR(100) DEFAULT 'cinematic',
                aspect_ratio VARCHAR(50) DEFAULT '16:9',
                metadata JSONB DEFAULT '{}'::jsonb,
                created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
                updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
            );

            CREATE TABLE IF NOT EXISTS scenes (
                id VARCHAR(64) PRIMARY KEY,
                storyboard_id VARCHAR(64) REFERENCES storyboards(id) ON DELETE CASCADE,
                scene_number INT NOT NULL,
                duration NUMERIC DEFAULT 5,
                description TEXT,
                visual_prompt TEXT,
                voiceover_text TEXT,
                music_mood VARCHAR(100),
                sfx_description TEXT,
                metadata JSONB DEFAULT '{}'::jsonb,
                created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
            );

            CREATE TABLE IF NOT EXISTS shots (
                id VARCHAR(64) PRIMARY KEY,
                scene_id VARCHAR(64) REFERENCES scenes(id) ON DELETE CASCADE,
                shot_number INT NOT NULL,
                title VARCHAR(255),
                camera_angle VARCHAR(100),
                movement VARCHAR(100),
                duration NUMERIC DEFAULT 3,
                visual_prompt TEXT,
                voiceover_text TEXT,
                sfx_text TEXT,
                image_asset_id VARCHAR(255),
                video_asset_id VARCHAR(255),
                character_ids JSONB DEFAULT '[]'::jsonb,
                location_id VARCHAR(100),
                props JSONB DEFAULT '[]'::jsonb,
                style_preset VARCHAR(100) DEFAULT 'cinematic',
                is_locked JSONB DEFAULT '{}'::jsonb,
                metadata JSONB DEFAULT '{}'::jsonb,
                status VARCHAR(50) DEFAULT 'pending',
                created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
                updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
            );
        `);
        tablesChecked = true;
    } catch (err: any) {
        console.warn('[FlowHandoffService] Table init notice:', err.message);
        tablesChecked = true;
    }
}

export class FlowHandoffService {
    /**
     * Exports all rendered visual, audio, and music assets from a Flow into
     * Sceneity's multi-track Timeline Video Editor (/video-editor/:id)
     */
    async exportFlowToTimeline({ userId, flowId, runId = null, title = null }: any) {
        await ensureHandoffTables();

        const flow = await flowRepository.getFlowById(flowId, userId);
        if (!flow) throw new Error('Workflow not found');

        const projectTitle = title || `${flow.name} — Timeline Cut`;
        const timelineData = await videoTimelineService.createProject(userId, projectTitle, {
            sourceFlowId: flowId,
            sourceRunId: runId
        });

        const videoTrack = timelineData.tracks.find((t) => t.type === 'video');
        const voiceTrack = timelineData.tracks.find((t) => t.type === 'voice');
        const musicTrack = timelineData.tracks.find((t) => t.type === 'music');
        const textTrack = timelineData.tracks.find((t) => t.type === 'text');

        // Fetch outputs from specific run or inspect nodes
        let nodeOutputsMap: Record<string, any> = {};
        if (runId) {
            const runRows = await pool.query(
                `SELECT node_id, outputs FROM flow_node_runs WHERE flow_run_id = $1 AND status = 'COMPLETED'`,
                [runId]
            );
            runRows.rows.forEach(r => {
                nodeOutputsMap[r.node_id] = r.outputs || {};
            });
        }

        let currentVideoTime = 0;
        let currentVoiceTime = 0;
        let currentMusicTime = 0;
        let totalClips = 0;

        const nodes = flow.nodes || [];

        for (const node of nodes) {
            const outs = nodeOutputsMap[node.id] || {};
            const config = node.config || {};

            // 1. Video / Image Clips on Video Track
            const mediaUrl = outs.video || outs.image || outs.url || config.videoUrl || config.imageUrl || null;
            if (mediaUrl && videoTrack) {
                const clipDuration = Number(outs.duration || config.duration || 5);
                const endTime = currentVideoTime + clipDuration;

                await pool.query(
                    `INSERT INTO video_clips (id, track_id, asset_id, start_time, end_time, trim_in, trim_out, metadata, created_at)
                     VALUES ($1, $2, $3, $4, $5, 0, $6, $7, NOW())`,
                    [
                        `clip_${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`,
                        videoTrack.id,
                        outs.assetId || null,
                        currentVideoTime,
                        endTime,
                        clipDuration,
                        JSON.stringify({
                            sourceNodeId: node.id,
                            nodeType: node.type,
                            prompt: config.prompt || '',
                            mediaUrl
                        })
                    ]
                );
                currentVideoTime = endTime;
                totalClips++;
            }

            // 2. Voiceover / Audio Clips on Voice Track
            const audioUrl = outs.audio || config.audioUrl || (node.type.includes('audio') && outs.url ? outs.url : null);
            if (audioUrl && !node.type.includes('music') && voiceTrack) {
                const audioDuration = Number(outs.duration || 4);
                const endTime = currentVoiceTime + audioDuration;

                await pool.query(
                    `INSERT INTO video_clips (id, track_id, asset_id, start_time, end_time, trim_in, trim_out, metadata, created_at)
                     VALUES ($1, $2, $3, $4, $5, 0, $6, $7, NOW())`,
                    [
                        `clip_${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`,
                        voiceTrack.id,
                        outs.assetId || null,
                        currentVoiceTime,
                        endTime,
                        audioDuration,
                        JSON.stringify({
                            sourceNodeId: node.id,
                            voice: config.voice || 'Rachel',
                            text: config.text || outs.text || '',
                            audioUrl
                        })
                    ]
                );
                currentVoiceTime = endTime;
                totalClips++;
            }

            // 3. Background Music Clips on Music Track
            const isMusic = node.type.includes('music') || config.mood;
            if (audioUrl && isMusic && musicTrack) {
                const musicDuration = Number(outs.duration || 15);
                const endTime = currentMusicTime + musicDuration;

                await pool.query(
                    `INSERT INTO video_clips (id, track_id, asset_id, start_time, end_time, trim_in, trim_out, metadata, created_at)
                     VALUES ($1, $2, $3, $4, $5, 0, $6, $7, NOW())`,
                    [
                        `clip_${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`,
                        musicTrack.id,
                        outs.assetId || null,
                        currentMusicTime,
                        endTime,
                        musicDuration,
                        JSON.stringify({
                            sourceNodeId: node.id,
                            genre: config.genre || 'cinematic',
                            audioUrl
                        })
                    ]
                );
                currentMusicTime = endTime;
                totalClips++;
            }
        }

        const maxDuration = Math.max(currentVideoTime, currentVoiceTime, currentMusicTime, 5);
        await pool.query('UPDATE video_projects SET duration = $1 WHERE id = $2', [
            maxDuration,
            timelineData.project.id
        ]);

        return {
            success: true,
            projectId: timelineData.project.id,
            editorUrl: `/video-editor/${timelineData.project.id}`,
            totalClips,
            duration: maxDuration
        };
    }

    /**
     * Exports Flow generated media and shots into Storyboard Studio (/storyboard/:id)
     */
    async exportFlowToStoryboard({ userId, flowId, runId = null, title = null }: any) {
        await ensureHandoffTables();

        const flow = await flowRepository.getFlowById(flowId, userId);
        if (!flow) throw new Error('Workflow not found');

        const storyboardTitle = title || `${flow.name} — Storyboard`;
        const sbId = `sb_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`;

        // 1. Create Storyboard record
        const sbRes = await pool.query(
            `INSERT INTO storyboards (id, user_id, title, prompt, style, aspect_ratio, metadata, created_at, updated_at)
             VALUES ($1, $2, $3, $4, $5, $6, $7, NOW(), NOW())
             RETURNING *`,
            [
                sbId,
                userId,
                storyboardTitle,
                flow.description || 'Exported from Flow Studio',
                'cinematic',
                '16:9',
                JSON.stringify({ sourceFlowId: flowId, sourceRunId: runId })
            ]
        );

        // Fetch outputs if runId provided
        let nodeOutputsMap: Record<string, any> = {};
        if (runId) {
            const runRows = await pool.query(
                `SELECT node_id, outputs FROM flow_node_runs WHERE flow_run_id = $1 AND status = 'COMPLETED'`,
                [runId]
            );
            runRows.rows.forEach(r => {
                nodeOutputsMap[r.node_id] = r.outputs || {};
            });
        }

        const nodes = flow.nodes || [];
        const mediaNodes = nodes.filter((n: any) => 
            n.type.includes('image') || n.type.includes('video')
        );

        // 2. Create Default Master Scene
        const sceneId = `scene_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`;
        await pool.query(
            `INSERT INTO scenes (id, storyboard_id, scene_number, duration, description, visual_prompt, created_at)
             VALUES ($1, $2, 1, $3, $4, $5, NOW())`,
            [
                sceneId,
                sbId,
                mediaNodes.length * 5,
                `Master Scene generated from Flow: ${flow.name}`,
                flow.description || ''
            ]
        );

        // 3. Create Shots from each media node
        let shotNumber = 1;
        for (const node of mediaNodes) {
            const outs = nodeOutputsMap[node.id] || {};
            const config = node.config || {};
            const shotId = `shot_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`;
            const isVideo = node.type.includes('video');
            const mediaUrl = outs.video || outs.image || outs.url || config.videoUrl || config.imageUrl || null;

            await pool.query(
                `INSERT INTO shots (id, scene_id, shot_number, title, camera_angle, movement, duration, visual_prompt, 
                                   image_asset_id, video_asset_id, status, metadata, created_at, updated_at)
                 VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, NOW(), NOW())`,
                [
                    shotId,
                    sceneId,
                    shotNumber,
                    config.title || `Shot ${shotNumber} (${node.type.split('.')[1] || 'Media'})`,
                    config.cameraAngle || 'cinematic',
                    config.cameraMotion || 'auto',
                    Number(outs.duration || config.duration || 5),
                    config.prompt || '',
                    !isVideo && outs.assetId ? outs.assetId : null,
                    isVideo && outs.assetId ? outs.assetId : null,
                    mediaUrl ? 'completed' : 'pending',
                    JSON.stringify({
                        sourceNodeId: node.id,
                        nodeType: node.type,
                        imageUrl: !isVideo ? mediaUrl : null,
                        videoUrl: isVideo ? mediaUrl : null
                    })
                ]
            );
            shotNumber++;
        }

        return {
            success: true,
            storyboardId: sbId,
            storyboardUrl: `/storyboard/${sbId}`,
            shotsCount: mediaNodes.length
        };
    }

    /**
     * Batch Execution: Runs a workflow across an array of varied inputs or variables
     */
    async batchRunFlow({ userId, flowId, batchVariables = [] }: any) {
        if (!Array.isArray(batchVariables) || batchVariables.length === 0) {
            throw new Error('Batch execution requires an array of input variable sets');
        }

        const flow = await flowRepository.getFlowById(flowId, userId);
        if (!flow) throw new Error('Workflow not found');

        const runs: any[] = [];

        for (let i = 0; i < batchVariables.length; i++) {
            const vars = batchVariables[i];
            const runTitle = `Batch #${i + 1} (${Object.keys(vars).slice(0, 2).map(k => `${k}=${vars[k]}`).join(', ')})`;

            // Initialize flow run in database
            const runRes = await pool.query(
                `INSERT INTO flow_runs (flow_id, user_id, status, total_credits, started_at)
                 VALUES ($1, $2, 'QUEUED', 0, NOW())
                 RETURNING id`,
                [flowId, userId]
            );
            const runId = runRes.rows[0].id;

            // Trigger execution with custom batch variables
            (executeFlowRun as any)(runId, flowId, userId, {
                variables: { ...(flow.variables || {}), ...vars },
                forceBypassCache: true
            }).catch((err: any) => {
                console.error(`[FlowHandoffService] Batch run ${runId} error:`, err.message);
            });

            runs.push({
                index: i + 1,
                runId,
                title: runTitle,
                variables: vars,
                status: 'QUEUED'
            });
        }

        return {
            success: true,
            flowId,
            totalQueued: runs.length,
            runs
        };
    }

    /**
     * Imports a Storyboard project into the current workflow DAG.
     * Generates Prompt input nodes, Image generators, and Composition nodes from scenes and shots.
     */
    async importStoryboardToFlow({ userId, flowId, storyboardId }: any) {
        await ensureHandoffTables();

        const flow = await flowRepository.getFlowById(flowId, userId);
        if (!flow) throw new Error('Workflow not found');

        // Fetch storyboard and its scenes
        const sbRes = await pool.query(`SELECT * FROM storyboards WHERE id = $1 AND (user_id = $2 OR user_id IS NULL)`, [storyboardId, userId]);
        if (sbRes.rows.length === 0) throw new Error('Storyboard not found');
        const storyboard = sbRes.rows[0];

        const scenesRes = await pool.query(
            `SELECT * FROM scenes WHERE storyboard_id = $1 ORDER BY scene_number ASC`,
            [storyboardId]
        );
        const scenes = scenesRes.rows;

        // Fetch shots
        const sceneIds = scenes.map(s => s.id);
        let shots: any[] = [];
        if (sceneIds.length > 0) {
            const shotsRes = await pool.query(
                `SELECT * FROM shots WHERE scene_id = ANY($1) ORDER BY shot_number ASC`,
                [sceneIds]
            );
            shots = shotsRes.rows;
        }

        const newNodes = [...(flow.nodes || [])];
        const newEdges = [...(flow.edges || [])];

        // Find initial layout offset
        let startX = 100;
        let startY = 100;
        if (newNodes.length > 0) {
            const maxX = Math.max(...newNodes.map(n => n.position?.x || 0));
            startX = maxX + 450;
        }

        const itemsToConvert = shots.length > 0 ? shots : scenes;
        let prevImageNodeId = null;

        itemsToConvert.forEach((item, idx) => {
            const promptText = item.visual_prompt || item.description || item.prompt || `Scene ${idx + 1}`;
            const promptNodeId = `node_prompt_sb_${Date.now()}_${idx}`;
            const imageNodeId = `node_img_sb_${Date.now()}_${idx}`;

            // 1. Text Prompt Input Node
            newNodes.push({
                id: promptNodeId,
                type: 'input.text',
                title: `Shot ${idx + 1} Prompt`,
                position: { x: startX, y: startY + (idx * 260) },
                config: { text: promptText }
            });

            // 2. Image Generator Node
            newNodes.push({
                id: imageNodeId,
                type: 'ai.image_gen',
                title: `Scene Render ${idx + 1}`,
                position: { x: startX + 380, y: startY + (idx * 260) },
                config: {
                    model: 'fal-ai/flux/schnell',
                    prompt: promptText,
                    aspectRatio: storyboard.aspect_ratio || '16:9'
                }
            });

            // Connect prompt -> image gen
            newEdges.push({
                id: `edge_${promptNodeId}_to_${imageNodeId}`,
                source: promptNodeId,
                sourceHandle: 'text',
                target: imageNodeId,
                targetHandle: 'prompt',
                sourceType: 'text',
                targetType: 'text'
            });

            prevImageNodeId = imageNodeId;
        });

        // 3. Append Composition Node if items were converted
        if (itemsToConvert.length > 0) {
            const compNodeId = `node_comp_sb_${Date.now()}`;
            newNodes.push({
                id: compNodeId,
                type: 'output.send_to_project',
                title: 'Storyboard Timeline Master',
                position: { x: startX + 800, y: startY + 100 },
                config: {}
            });

            if (prevImageNodeId) {
                newEdges.push({
                    id: `edge_${prevImageNodeId}_to_${compNodeId}`,
                    source: prevImageNodeId,
                    sourceHandle: 'image',
                    target: compNodeId,
                    targetHandle: 'video',
                    sourceType: 'image',
                    targetType: 'video'
                });
            }
        }

        const updatedFlow = await flowRepository.updateFlow(flowId, userId, {
            nodes: newNodes,
            edges: newEdges
        }, true, `Imported ${itemsToConvert.length} shots from Storyboard: ${storyboard.title}`);

        return {
            success: true,
            flow: updatedFlow,
            importedCount: itemsToConvert.length,
            storyboardTitle: storyboard.title
        };
    }

    /**
     * Saves a generated flow media asset directly into Sceneity's Media Vault (assets table).
     */
    async saveFlowOutputToVault({ userId, url, type = 'image', title = 'Flow Render' }: any) {
        if (!url) throw new Error('Asset URL is required');
        const assetId = `ast_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;
        const query = `
            INSERT INTO assets (id, user_id, type, source, url, metadata, created_at, updated_at)
            VALUES ($1, $2, $3, 'flow', $4, $5, NOW(), NOW())
            RETURNING *
        `;
        const res = await pool.query(query, [
            assetId,
            userId || null,
            type,
            url,
            JSON.stringify({ title, source: 'Flow Studio' })
        ]);
        return {
            success: true,
            asset: res.rows[0],
            message: 'Media asset saved to your Sceneity Media Vault!'
        };
    }
}

export const flowHandoffService = new FlowHandoffService();
export default flowHandoffService;
