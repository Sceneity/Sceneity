import express from 'express';
import { generateVideo, animateImageToVideo, enhancePrompt } from './controllers/generationController.js';
import { editVideo } from './controllers/editController.js';
import { getVideoHistory, toggleFavorite, deleteVideo } from './controllers/historyController.js';
import { applyVideoEffect } from './controllers/effectsController.js';

import { authMiddleware, optionalAuth } from '../../middlewares/authMiddleware.js';
import { generationLimiter } from '../../middlewares/rateLimiter.js';
import editorRoutes from './editor/routes/editorRoutes.js';

const router = express.Router();

router.use('/editor', editorRoutes);

// Video Generation
router.post('/generate', optionalAuth, generationLimiter, generateVideo);
router.post('/edit', optionalAuth, generationLimiter, editVideo);
router.post('/img2video', optionalAuth, generationLimiter, animateImageToVideo);
router.post('/enhance-prompt', optionalAuth, enhancePrompt);
router.post('/effects/apply', optionalAuth, applyVideoEffect);

// Video History
router.get('/history', authMiddleware, getVideoHistory);
router.patch('/:id/favorite', authMiddleware, toggleFavorite);
router.delete('/:id', authMiddleware, deleteVideo);

export default router;

