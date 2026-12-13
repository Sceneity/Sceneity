import pool from '../config/db.js';
import crypto from 'crypto';

let tablesEnsured = false;
export const ensureAudioLibraryTables = async () => {
    if (tablesEnsured) return;
    try {
        await pool.query(`
            CREATE TABLE IF NOT EXISTS audio_favorites (
                user_id VARCHAR(255) NOT NULL,
                audio_id VARCHAR(255) NOT NULL,
                created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
                PRIMARY KEY (user_id, audio_id)
            );
            CREATE TABLE IF NOT EXISTS audio_playlists (
                id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                user_id VARCHAR(255) NOT NULL,
                name VARCHAR(255) NOT NULL,
                description TEXT,
                created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
            );
            CREATE TABLE IF NOT EXISTS audio_playlist_songs (
                playlist_id UUID NOT NULL,
                audio_id VARCHAR(255) NOT NULL,
                added_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
                PRIMARY KEY (playlist_id, audio_id)
            );
        `);
        tablesEnsured = true;
    } catch (err: any) {
        console.warn('[AudioLibraryController] Table ensure warning:', err.message);
    }
};

// --- Favorites ---
export const getFavorites = async (req: any, res: any) => {
    try {
        const userId = req.user?.id;
        if (!userId) return res.status(401).json({ error: 'Authentication required' });
        await ensureAudioLibraryTables();

        const query = `
            SELECT ag.*, f.created_at as favorited_at
            FROM audio_favorites f
            JOIN audio_generations ag ON f.audio_id::text = ag.id::text
            WHERE f.user_id::text = $1::text
            ORDER BY f.created_at DESC
        `;
        const { rows } = await pool.query(query, [userId]);
        res.status(200).json(rows || []);
    } catch (error: any) {
        console.error('Error fetching favorites:', error.message);
        res.status(200).json([]);
    }
};

export const toggleFavorite = async (req: any, res: any) => {
    try {
        const userId = req.user?.id;
        const { songId } = req.params;
        if (!userId) return res.status(401).json({ error: 'Authentication required' });
        if (!songId) return res.status(400).json({ error: 'songId is required' });
        await ensureAudioLibraryTables();

        // Check if exists
        const checkQuery = `SELECT * FROM audio_favorites WHERE user_id = $1 AND audio_id = $2`;
        const checkResult = await pool.query(checkQuery, [String(userId), String(songId)]);

        if (checkResult.rows.length > 0) {
            // Remove
            await pool.query(`DELETE FROM audio_favorites WHERE user_id = $1 AND audio_id = $2`, [String(userId), String(songId)]);
            return res.status(200).json({ success: true, status: 'removed', isFavorite: false });
        } else {
            // Add
            await pool.query(
                `INSERT INTO audio_favorites (user_id, audio_id) VALUES ($1, $2) ON CONFLICT (user_id, audio_id) DO NOTHING`,
                [String(userId), String(songId)]
            );
            return res.status(200).json({ success: true, status: 'added', isFavorite: true });
        }
    } catch (error: any) {
        console.error('Error toggling favorite:', error.message);
        res.status(500).json({ error: 'Failed to toggle favorite', details: error.message });
    }
};

// --- Playlists ---
export const getPlaylists = async (req: any, res: any) => {
    try {
        const userId = req.user?.id;
        if (!userId) return res.status(401).json({ error: 'Authentication required' });
        await ensureAudioLibraryTables();

        const query = `
            SELECT p.*,
                   COALESCE(
                       json_agg(ag.* ORDER BY ps.added_at DESC) FILTER (WHERE ag.id IS NOT NULL),
                       '[]'
                   ) as songs
            FROM audio_playlists p
            LEFT JOIN audio_playlist_songs ps ON p.id = ps.playlist_id
            LEFT JOIN audio_generations ag ON ps.audio_id::text = ag.id::text
            WHERE p.user_id::text = $1::text
            GROUP BY p.id
            ORDER BY p.created_at DESC
        `;
        const { rows } = await pool.query(query, [userId]);
        res.status(200).json(rows || []);
    } catch (error: any) {
        console.error('Error fetching playlists:', error.message);
        res.status(200).json([]);
    }
};

export const createPlaylist = async (req: any, res: any) => {
    try {
        const userId = req.user?.id;
        const { name, description } = req.body;
        if (!userId) return res.status(401).json({ error: 'Authentication required' });
        if (!name) return res.status(400).json({ error: 'Playlist name is required' });
        await ensureAudioLibraryTables();

        const query = `
            INSERT INTO audio_playlists (user_id, name, description)
            VALUES ($1, $2, $3)
            RETURNING *
        `;
        const { rows } = await pool.query(query, [userId, name, description || null]);
        res.status(201).json({ ...rows[0], songs: [] });
    } catch (error: any) {
        console.error('Error creating playlist:', error.message);
        res.status(500).json({ error: 'Failed to create playlist' });
    }
};

export const addSongToPlaylist = async (req: any, res: any) => {
    try {
        const { playlistId } = req.params;
        const { songId } = req.body;
        await ensureAudioLibraryTables();

        const query = `
            INSERT INTO audio_playlist_songs (playlist_id, audio_id)
            VALUES ($1, $2)
            ON CONFLICT (playlist_id, audio_id) DO NOTHING
            RETURNING *
        `;
        await pool.query(query, [playlistId, songId]);
        res.status(200).json({ success: true });
    } catch (error: any) {
        console.error('Error adding song to playlist:', error.message);
        res.status(500).json({ error: 'Failed to add song' });
    }
};

// --- Share ---
export const generateShareLink = async (req: any, res: any) => {
    try {
        const userId = req.user?.id;
        const { songId } = req.params;
        if (!userId) return res.status(401).json({ error: 'Authentication required' });
        
        const shareCode = crypto.randomBytes(8).toString('hex');
        const shareUrl = `${process.env.CLIENT_URL || 'http://localhost:5173'}/audio/share/${shareCode}`;
        res.status(200).json({ url: shareUrl });
    } catch (error: any) {
        console.error('Error generating share link:', error.message);
        res.status(500).json({ error: 'Failed to generate share link' });
    }
};
