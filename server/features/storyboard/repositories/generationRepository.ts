import pool from '../../../config/db.js';

export class GenerationRepository {
    async createJob({
        id,
        userId,
        storyboardId,
        sceneId,
        shotId,
        type,
        provider,
        model,
        idempotencyKey,
        creditsReserved = 0,
        requestPayload = {}
    }: any) {
        const jobId = id || `genjob_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;
        const query = `
            INSERT INTO generation_jobs (
                id, user_id, storyboard_id, scene_id, shot_id, type, provider, model,
                status, idempotency_key, credits_reserved, credits_used, request_payload,
                created_at, updated_at
            ) VALUES (
                $1, $2, $3, $4, $5, $6, $7, $8,
                'QUEUED', $9, $10, 0, $11,
                NOW(), NOW()
            ) RETURNING *;
        `;
        const res = await pool.query(query, [
            jobId,
            userId || null,
            storyboardId || null,
            sceneId || null,
            shotId || null,
            type,
            provider || 'sceneity_ai',
            model || 'standard',
            idempotencyKey || null,
            creditsReserved,
            JSON.stringify(requestPayload)
        ]);
        return res.rows[0];
    }

    async getJobById(jobId: any) {
        const query = `
            SELECT j.*,
                COALESCE(
                    json_agg(DISTINCT jsonb_build_object(
                        'id', o.id,
                        'asset_id', o.asset_id,
                        'output_type', o.output_type,
                        'url', COALESCE(ma.url, ma.cdn_url, ma.original_url),
                        'thumbnail_url', ma.thumbnail_url,
                        'metadata', o.metadata
                    )) FILTER (WHERE o.id IS NOT NULL), '[]'
                ) as outputs
            FROM generation_jobs j
            LEFT JOIN generation_outputs o ON o.generation_job_id = j.id
            LEFT JOIN media_assets ma ON ma.id = o.asset_id
            WHERE j.id = $1
            GROUP BY j.id;
        `;
        const res = await pool.query(query, [jobId]);
        return res.rows[0] || null;
    }

    async getJobByIdempotencyKey(key: any) {
        if (!key) return null;
        const res = await pool.query('SELECT * FROM generation_jobs WHERE idempotency_key = $1', [key]);
        return res.rows[0] || null;
    }

    async updateJobStatus(jobId: any, status: any, { startedAt, completedAt, errorCode, errorMessage, result, creditsUsed }: Record<string, any> = {}) {
        const setClauses = ['status = $2', 'updated_at = NOW()'];
        const values = [jobId, status];
        let idx = 3;

        if (startedAt) {
            setClauses.push(`started_at = NOW()`);
        }
        if (completedAt) {
            setClauses.push(`completed_at = NOW()`);
        }
        if (errorCode !== undefined) {
            setClauses.push(`error_code = $${idx}`);
            values.push(errorCode);
            idx++;
        }
        if (errorMessage !== undefined) {
            setClauses.push(`error = $${idx}`);
            values.push(errorMessage);
            idx++;
        }
        if (result !== undefined) {
            setClauses.push(`result = $${idx}`);
            values.push(typeof result === 'object' ? JSON.stringify(result) : result);
            idx++;
        }
        if (creditsUsed !== undefined) {
            setClauses.push(`credits_used = $${idx}`);
            values.push(creditsUsed);
            idx++;
        }

        const query = `UPDATE generation_jobs SET ${setClauses.join(', ')} WHERE id = $1 RETURNING *;`;
        const res = await pool.query(query, values);
        return res.rows[0] || null;
    }

    async addJobOutput(jobId: any, assetId: any, outputType = 'media', metadata: Record<string, any> = {}) {
        const query = `
            INSERT INTO generation_outputs (generation_job_id, asset_id, output_type, metadata, created_at)
            VALUES ($1, $2, $3, $4, NOW())
            RETURNING *;
        `;
        const res = await pool.query(query, [jobId, assetId, outputType, JSON.stringify(metadata)]);
        return res.rows[0];
    }

    async logShotGeneration({ shotId, userId, type, prompt, resultUrl, creditsUsed = 0, status = 'completed', metadata = {} }: any) {
        const query = `
            INSERT INTO shot_generations (shot_id, user_id, type, prompt, result_url, credits_used, status, metadata, created_at)
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8, NOW())
            RETURNING *;
        `;
        const res = await pool.query(query, [
            shotId,
            userId || null,
            type,
            prompt || '',
            resultUrl || null,
            creditsUsed,
            status,
            JSON.stringify(metadata)
        ]);
        return res.rows[0];
    }

    async getGenerationsByShotId(shotId: any) {
        const query = `
            SELECT sg.*, sg.result_url as url
            FROM shot_generations sg
            WHERE sg.shot_id = $1
            ORDER BY sg.created_at DESC;
        `;
        const res = await pool.query(query, [shotId]);
        return res.rows;
    }
}

export default new GenerationRepository();
