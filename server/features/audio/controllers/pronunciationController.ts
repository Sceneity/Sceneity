import pool from '../../../config/db.js';

export const getPronunciations = async (req: any, res: any) => {
    try {
        const userId = req.user?.id;
        const result = await pool.query('SELECT id, word, alias FROM audio_pronunciations WHERE user_id = $1 ORDER BY created_at DESC', [userId]);
        res.json({ success: true, pronunciations: result.rows });
    } catch (err) { res.status(500).json({ error: 'Failed to fetch pronunciations' }); }
};

export const addPronunciation = async (req: any, res: any) => {
    try {
        const userId = req.user?.id;
        const { word, alias } = req.body;
        if (!word || !alias) return res.status(400).json({ error: 'Word and alias are required' });
        const result = await pool.query('INSERT INTO audio_pronunciations (user_id, word, alias) VALUES ($1, $2, $3) RETURNING id, word, alias', [userId, word.trim(), alias.trim()]);
        res.status(201).json({ success: true, pronunciation: result.rows[0] });
    } catch (err) { res.status(500).json({ error: 'Failed to add pronunciation' }); }
};

export const removePronunciation = async (req: any, res: any) => {
    try {
        const userId = req.user?.id;
        const { id } = req.params;
        await pool.query('DELETE FROM audio_pronunciations WHERE id = $1 AND user_id = $2', [id, userId]);
        res.json({ success: true });
    } catch (err) { res.status(500).json({ error: 'Failed to remove pronunciation' }); }
};
