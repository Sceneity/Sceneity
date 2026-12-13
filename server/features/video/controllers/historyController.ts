import pool from '../../../config/db.js';

export const getVideoHistory = async (req: any, res: any) => {
    try {
        const userId = req.user?.id;
        if (!userId) {
            return res.json({ success: true, videos: [] });
        }

        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 20;
        const offset = (page - 1) * limit;

        const result = await pool.query(
            `SELECT id, prompt, style, provider, video_url, thumbnail_url, duration, width, height, status, job_id, is_favorite, quality, generation_time_ms, created_at, aspect_ratio, include_audio
             FROM video_generations
             WHERE user_id = $1 ORDER BY created_at DESC LIMIT $2 OFFSET $3`,
            [userId, limit, offset]
        );

        const countResult = await pool.query('SELECT COUNT(*) FROM video_generations WHERE user_id = $1', [userId]);

        res.json({
            success: true, videos: result.rows,
            total: parseInt(countResult.rows[0].count), page, totalPages: Math.ceil(parseInt(countResult.rows[0].count) / limit),
        });
    } catch (err) {
        console.error('[HistoryController] History error:', err);
        res.status(500).json({ error: 'Failed to fetch video history' });
    }
};

export const toggleFavorite = async (req: any, res: any) => {
    try {
        const userId = req.user?.id;
        const videoId = req.params.id;
        if (!userId) return res.status(401).json({ error: 'Authentication required' });

        const result = await pool.query(
            `UPDATE video_generations SET is_favorite = NOT is_favorite WHERE id = $1 AND user_id = $2 RETURNING id, is_favorite`,
            [videoId, userId]
        );

        if (result.rowCount === 0) return res.status(404).json({ error: 'Video not found' });
        res.json({ success: true, ...result.rows[0] });
    } catch (err) {
        console.error('[HistoryController] Favorite error:', err);
        res.status(500).json({ error: 'Failed to toggle favorite' });
    }
};

export const deleteVideo = async (req: any, res: any) => {
    try {
        const userId = req.user?.id;
        const videoId = req.params.id;
        if (!userId) return res.status(401).json({ error: 'Authentication required' });

        const result = await pool.query(
            'DELETE FROM video_generations WHERE id = $1 AND user_id = $2 RETURNING id',
            [videoId, userId]
        );

        if (result.rowCount === 0) return res.status(404).json({ error: 'Video not found' });
        res.json({ success: true });
    } catch (err) {
        console.error('[HistoryController] Delete error:', err);
        res.status(500).json({ error: 'Failed to delete video' });
    }
};
