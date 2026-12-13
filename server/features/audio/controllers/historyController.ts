import pool from '../../../config/db.js';
import fs from 'fs/promises';
import { resolveLocalAudioPath } from '../services/generationService.js';
import { sanitizeDownloadName, extensionFromAudio } from '../utils/audioFormatting.js';

export const getAudioHistory = async (req: any, res: any) => {
    try {
        const userId = req.user?.id;
        if (!userId) return res.json({ success: true, items: [] });
        const page = Math.max(1, parseInt(req.query.page) || 1);
        const limit = Math.min(parseInt(req.query.limit) || 20, 100);
        const offset = (page - 1) * limit;

        const result = await pool.query(
            `SELECT id, prompt, title, genre, audio_url, cover_url, lyrics, duration, provider, status, generation_time_ms, audio_type, voice_id, settings, metadata, parent_id, download_count, last_downloaded_at, created_at
             FROM audio_generations WHERE user_id = $1 ORDER BY created_at DESC LIMIT $2 OFFSET $3`,
            [userId, limit, offset]
        );
        const countResult = await pool.query('SELECT COUNT(*) FROM audio_generations WHERE user_id = $1', [userId]);

        res.json({ success: true, items: result.rows, total: parseInt(countResult.rows[0].count), page, totalPages: Math.ceil(parseInt(countResult.rows[0].count) / limit) });
    } catch (err) { res.status(500).json({ error: 'Failed to fetch history' }); }
};

export const deleteAudio = async (req: any, res: any) => {
    try {
        const userId = req.user?.id;
        const audioId = req.params.id;
        if (!userId) return res.status(401).json({ error: 'Authentication required' });

        await pool.query('DELETE FROM audio_downloads WHERE audio_generation_id = $1 AND user_id = $2', [audioId, userId]);
        const result = await pool.query('DELETE FROM audio_generations WHERE id = $1 AND user_id = $2 RETURNING id', [audioId, userId]);

        if (result.rowCount === 0) return res.status(404).json({ error: 'Audio not found' });
        res.json({ success: true });
    } catch (err) { res.status(500).json({ error: 'Failed to delete audio' }); }
};

export const downloadAudio = async (req: any, res: any) => {
    try {
        const userId = req.user?.id;
        const audioId = req.params.id;
        if (!userId) return res.status(401).json({ error: 'Authentication required' });

        const { rows } = await pool.query(`SELECT id, title, audio_url, audio_type, provider FROM audio_generations WHERE id = $1 AND user_id = $2 LIMIT 1`, [audioId, userId]);
        const audio = rows[0];
        if (!audio) return res.status(404).json({ error: 'Audio not found' });
        if (!audio.audio_url) return res.status(404).json({ error: 'Audio file is not available' });

        const downloadNameBase = sanitizeDownloadName(audio.title || audio.audio_type || 'audio');

        if (/^https?:\/\//i.test(audio.audio_url)) {
            await pool.query(`UPDATE audio_generations SET download_count = COALESCE(download_count, 0) + 1, last_downloaded_at = NOW() WHERE id = $1 AND user_id = $2`, [audioId, userId]);
            await pool.query(`INSERT INTO audio_downloads (user_id, audio_generation_id, download_url, file_name, provider, audio_type, ip_address, user_agent) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`, [userId, audioId, audio.audio_url, downloadNameBase, audio.provider, audio.audio_type, req.ip, req.get('user-agent') || null]).catch(() => {});
            return res.redirect(audio.audio_url);
        }

        const filePath = await resolveLocalAudioPath(audio.audio_url, req);
        await fs.access(filePath);
        const fileName = `${downloadNameBase}${extensionFromAudio(audio.audio_url)}`;

        await pool.query(`UPDATE audio_generations SET download_count = COALESCE(download_count, 0) + 1, last_downloaded_at = NOW() WHERE id = $1 AND user_id = $2`, [audioId, userId]);
        await pool.query(`INSERT INTO audio_downloads (user_id, audio_generation_id, download_url, file_name, provider, audio_type, ip_address, user_agent) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`, [userId, audioId, audio.audio_url, fileName, audio.provider, audio.audio_type, req.ip, req.get('user-agent') || null]).catch(() => {});

        return res.download(filePath, fileName);
    } catch (err: any) {
        const status = err.code === 'ENOENT' ? 404 : 500;
        res.status(status).json({ error: status === 404 ? 'Audio file not found' : 'Failed to download audio' });
    }
};
