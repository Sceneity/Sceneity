import crypto from 'crypto';
import pool from '../../config/db.js';

class AudioMixingService {
    /**
     * Create or retrieve audio project tracks
     */
    async getOrCreateProjectTracks(projectId: any) {
        const res = await pool.query(
            'SELECT * FROM audio_tracks WHERE project_id = $1 ORDER BY created_at ASC',
            [projectId]
        );

        if (res.rows.length > 0) {
            return res.rows;
        }

        // Initialize default tracks
        const defaultTracks = [
            { name: 'Voiceover', type: 'voice', volume: 1.0, pan: 0 },
            { name: 'Background Music', type: 'music', volume: 0.6, pan: 0 },
            { name: 'Sound Effects', type: 'sfx', volume: 0.8, pan: 0 },
            { name: 'Ambience', type: 'ambience', volume: 0.4, pan: 0 }
        ];

        const created: any[] = [];
        for (const t of defaultTracks) {
            const trackId = `atrk_${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`;
            const insertRes = await pool.query(
                `INSERT INTO audio_tracks (id, project_id, name, type, volume, pan, clips, created_at, updated_at)
                 VALUES ($1, $2, $3, $4, $5, $6, '[]'::jsonb, NOW(), NOW())
                 RETURNING *`,
                [trackId, projectId, t.name, t.type, t.volume, t.pan]
            );
            created.push(insertRes.rows[0]);
        }

        return created;
    }

    /**
     * Update a track's mixing properties (volume, pan, mute, solo)
     */
    async updateTrackMixing(trackId: any, updates: Record<string, any> = {}) {
        const { volume, pan, muted, solo, clips } = updates;
        const res = await pool.query(
            `UPDATE audio_tracks SET
                volume = COALESCE($1, volume),
                pan = COALESCE($2, pan),
                muted = COALESCE($3, muted),
                solo = COALESCE($4, solo),
                clips = COALESCE($5, clips),
                updated_at = NOW()
             WHERE id = $6 RETURNING *`,
            [volume, pan, muted, solo, clips ? JSON.stringify(clips) : null, trackId]
        );
        return res.rows[0];
    }
}

export const audioMixingService = new AudioMixingService();
export default audioMixingService;
