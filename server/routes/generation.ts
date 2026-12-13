import express from 'express';
import { authenticateToken } from '../middlewares/authMiddleware.js';
import {
    generateImage,
    generateVideo,
    generateVoice,
    generateMusic,
    generateChat,
    generateAmbience,
    generateFoley
} from '../features/generation/controller.js';

const router = express.Router();

router.post('/chat', authenticateToken, generateChat);
router.post('/image', authenticateToken, generateImage);
router.post('/video', authenticateToken, generateVideo);
router.post('/voice', authenticateToken, generateVoice);
router.post('/music', authenticateToken, generateMusic);
router.post('/ambience', authenticateToken, generateAmbience);
router.post('/foley', authenticateToken, generateFoley);

export default router;
