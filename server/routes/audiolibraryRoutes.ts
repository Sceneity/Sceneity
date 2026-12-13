import express from 'express';
import { authMiddleware } from '../middlewares/authMiddleware.js';
import {
    getFavorites,
    toggleFavorite,
    getPlaylists,
    createPlaylist,
    addSongToPlaylist,
    generateShareLink
} from '../controllers/audiolibraryController.js';

const router = express.Router();

// Apply auth middleware to all library routes
router.use(authMiddleware);

// Favorites
router.get('/favorites', getFavorites);
router.post('/favorites/:songId', toggleFavorite);

// Playlists
router.get('/playlists', getPlaylists);
router.post('/playlists', createPlaylist);
router.post('/playlists/:playlistId/songs', addSongToPlaylist);

// Sharing
router.post('/share/:songId', generateShareLink);

export default router;
