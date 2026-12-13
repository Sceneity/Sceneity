import crypto from 'crypto';
import pool from '../../config/db.js';

class VideoTimelineService {
    /**
     * Create a new multi-track video timeline project
     */
    async createProject(userId: any, title = 'Untitled Video', options: Record<string, any> = {}) {
        const projectId = `vproj_${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`;
        const { width = 1920, height = 1080, fps = 30 } = options;

        await pool.query(
            `INSERT INTO video_projects (id, user_id, title, width, height, fps, duration, metadata, created_at, updated_at)
             VALUES ($1, $2, $3, $4, $5, $6, 0, $7, NOW(), NOW())`,
            [projectId, userId, title, width, height, fps, JSON.stringify(options)]
        );

        // Default tracks: Video 1, Voice, Music, SFX, Text
        const defaultTracks = [
            { type: 'video', name: 'Video 1', order: 0 },
            { type: 'voice', name: 'Voiceover', order: 1 },
            { type: 'music', name: 'Background Music', order: 2 },
            { type: 'sfx', name: 'Sound Effects', order: 3 },
            { type: 'text', name: 'Subtitles / Text', order: 4 }
        ];

        for (const track of defaultTracks) {
            await pool.query(
                `INSERT INTO video_tracks (id, project_id, type, name, track_order, created_at)
                 VALUES ($1, $2, $3, $4, $5, NOW())`,
                [`trk_${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`, projectId, track.type, track.name, track.order]
            );
        }

        return this.getProjectTimeline(projectId, userId);
    }

    /**
     * Get full multi-track timeline for a project
     */
    async getProjectTimeline(projectId: any, userId: any) {
        const projectRes = await pool.query(
            'SELECT * FROM video_projects WHERE id = $1',
            [projectId]
        );
        if (projectRes.rows.length === 0) {
            throw new Error(`Video project '${projectId}' not found`);
        }

        const project = projectRes.rows[0];
        const tracksRes = await pool.query(
            'SELECT * FROM video_tracks WHERE project_id = $1 ORDER BY track_order ASC',
            [projectId]
        );

        const tracks: any[] = [];
        for (const track of tracksRes.rows) {
            const clipsRes = await pool.query(
                `SELECT c.*, a.url AS asset_url, a.type AS asset_type, a.duration AS asset_duration
                 FROM video_clips c
                 LEFT JOIN assets a ON c.asset_id = a.id
                 WHERE c.track_id = $1 ORDER BY c.start_time ASC`,
                [track.id]
            );
            tracks.push({
                ...track,
                clips: clipsRes.rows
            });
        }

        return {
            success: true,
            project,
            tracks
        };
    }

    /**
     * Convert AI Director Storyboard Scenes into timeline clips
     */
    async convertStoryboardToTimeline(userId: any, storyboardId: any) {
        const sbRes = await pool.query('SELECT * FROM storyboards WHERE id = $1', [storyboardId]);
        if (sbRes.rows.length === 0) throw new Error('Storyboard not found');
        const storyboard = sbRes.rows[0];

        const scenesRes = await pool.query(
            'SELECT * FROM scenes WHERE storyboard_id = $1 ORDER BY scene_number ASC',
            [storyboardId]
        );

        const project = await this.createProject(userId, `${storyboard.title || 'Director'} - Timeline`);
        const videoTrack = project.tracks.find((t) => t.type === 'video');
        const voiceTrack = project.tracks.find((t) => t.type === 'voice');

        let currentTime = 0;
        for (const scene of scenesRes.rows) {
            const duration = Number(scene.duration || 5);
            const endTime = currentTime + duration;

            if (videoTrack) {
                await pool.query(
                    `INSERT INTO video_clips (id, track_id, start_time, end_time, trim_in, trim_out, metadata, created_at)
                     VALUES ($1, $2, $3, $4, 0, $5, $6, NOW())`,
                    [
                        `clip_${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`,
                        videoTrack.id,
                        currentTime,
                        endTime,
                        duration,
                        JSON.stringify({ sceneNumber: scene.scene_number, description: scene.description, visualPrompt: scene.visual_prompt })
                    ]
                );
            }

            if (voiceTrack && scene.voiceover_text) {
                await pool.query(
                    `INSERT INTO video_clips (id, track_id, start_time, end_time, trim_in, trim_out, metadata, created_at)
                     VALUES ($1, $2, $3, $4, 0, $5, $6, NOW())`,
                    [
                        `clip_${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`,
                        voiceTrack.id,
                        currentTime,
                        endTime,
                        duration,
                        JSON.stringify({ voiceoverText: scene.voiceover_text })
                    ]
                );
            }

            currentTime = endTime;
        }

        // Update project duration
        await pool.query('UPDATE video_projects SET duration = $1 WHERE id = $2', [currentTime, project.project.id]);

        return this.getProjectTimeline(project.project.id, userId);
    }
}

export const videoTimelineService = new VideoTimelineService();
export default videoTimelineService;
