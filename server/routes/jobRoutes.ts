import express from 'express';
import pool from '../config/db.js';

const router = express.Router();

router.get('/:jobId', async (req: any, res: any) => {
    const { jobId } = req.params;

    if (!jobId) {
        return res.status(400).json({ error: 'Job ID is required' });
    }

    try {
        // We use the database ID as the job ID for simplicity, so we can poll the DB
        // to see if the status is 'completed' or 'failed'
        let result = await pool.query('SELECT status, image_url as url, provider, prompt, width, height FROM image_generations WHERE id = $1', [jobId]);
        
        if (result.rows.length > 0) {
            return res.json({ success: true, kind: 'image', ...result.rows[0] });
        }

        result = await pool.query('SELECT status, video_url as url, provider, prompt, duration FROM video_generations WHERE id = $1', [jobId]);
        if (result.rows.length > 0) {
            return res.json({ success: true, kind: 'video', ...result.rows[0] });
        }

        result = await pool.query('SELECT status, audio_url as url, provider, prompt, duration FROM audio_generations WHERE id = $1', [jobId]);
        if (result.rows.length > 0) {
            return res.json({ success: true, kind: 'audio', ...result.rows[0] });
        }

        return res.status(404).json({ error: 'Job not found' });
    } catch (err: any) {
        console.error('[JobsRoute] Error fetching job:', err.message);
        return res.status(500).json({ error: 'Internal Server Error' });
    }
});

export default router;
