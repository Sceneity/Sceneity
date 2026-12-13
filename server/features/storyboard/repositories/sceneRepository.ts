import pool from '../../../config/db.js';

export class SceneRepository {
    async createScene({ storyboardId, sceneNumber, duration = 5.0, description, musicMood, visualPrompt, locationId, timeOfDay, environment, heading, intExt, objective, emotionalBeat, pacing, productionStatus }: any) {
        const id = `scene_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;
        const query = `
            INSERT INTO scenes (id, storyboard_id, scene_number, duration, description, music_mood, visual_prompt, location_id, time_of_day, environment, heading, int_ext, objective, emotional_beat, pacing, production_status, created_at, updated_at)
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, NOW(), NOW())
            RETURNING *;
        `;
        const res = await pool.query(query, [
            id,
            storyboardId,
            sceneNumber || 1,
            duration,
            description || '',
            musicMood || null,
            visualPrompt || null,
            locationId || null,
            timeOfDay || 'day',
            environment || 'interior',
            heading || '',
            intExt || 'INT',
            objective || '',
            emotionalBeat || '',
            pacing || 'moderate',
            productionStatus || 'DRAFT'
        ]);
        return res.rows[0];
    }

    async getSceneById(sceneId: any) {
        const res = await pool.query('SELECT * FROM scenes WHERE id = $1', [sceneId]);
        return res.rows[0] || null;
    }

    async getScenesByStoryboardId(storyboardId: any) {
        const res = await pool.query(
            'SELECT * FROM scenes WHERE storyboard_id = $1 ORDER BY scene_number ASC',
            [storyboardId]
        );
        return res.rows;
    }

    async updateScene(sceneId: any, updates: any) {
        const allowedFields = {
            sceneNumber: 'scene_number',
            title: 'title',
            heading: 'heading',
            duration: 'duration',
            description: 'description',
            musicMood: 'music_mood',
            visualPrompt: 'visual_prompt',
            locationId: 'location_id',
            timeOfDay: 'time_of_day',
            environment: 'environment',
            intExt: 'int_ext',
            int_ext: 'int_ext',
            objective: 'objective',
            emotionalBeat: 'emotional_beat',
            emotional_beat: 'emotional_beat',
            pacing: 'pacing',
            productionStatus: 'production_status',
            production_status: 'production_status'
        };

        const setClauses: any[] = [];
        const values = [sceneId];
        let paramIndex = 2;

        for (const [key, val] of Object.entries(updates)) {
            if ((allowedFields as Record<string, string>)[key] && val !== undefined) {
                setClauses.push(`${(allowedFields as Record<string, string>)[key]} = $${paramIndex}`);
                values.push(val);
                paramIndex++;
            }
        }

        if (setClauses.length === 0) {
            return this.getSceneById(sceneId);
        }

        setClauses.push(`updated_at = NOW()`);
        const query = `UPDATE scenes SET ${setClauses.join(', ')} WHERE id = $1 RETURNING *;`;
        const res = await pool.query(query, values);
        return res.rows[0] || null;
    }

    async deleteScene(sceneId: any) {
        const res = await pool.query('DELETE FROM scenes WHERE id = $1 RETURNING *;', [sceneId]);
        return res.rows[0] || null;
    }

    async reorderScenes(storyboardId: any, sceneOrderIds: any) {
        const client = await pool.connect();
        try {
            await client.query('BEGIN');
            for (let i = 0; i < sceneOrderIds.length; i++) {
                await client.query(
                    'UPDATE scenes SET scene_number = $1, updated_at = NOW() WHERE id = $2 AND storyboard_id = $3',
                    [i + 1, sceneOrderIds[i], storyboardId]
                );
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
}

export default new SceneRepository();
