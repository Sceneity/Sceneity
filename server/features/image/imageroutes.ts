import express from 'express';
import { designImage, generateRelativeImage } from './controllers/generationController.js';
import { editImage } from './controllers/editController.js';
import { getImageHistory, toggleFavorite, deleteImage } from './controllers/historyController.js';
import { getPickerItems } from './controllers/pickerController.js';
import { proxyImage } from './controllers/proxyController.js';
import { relightImage, restoreFaceImage } from './controllers/effectsController.js';

import { authMiddleware, optionalAuth } from '../../middlewares/authMiddleware.js';
import { generationLimiter } from '../../middlewares/rateLimiter.js';
import editorRoutes from './editor/routes/editorRoutes.js';
import { uploadFalEdit, handleFalEdit, handleFalWebhook } from './falcontroller.js';

const router = express.Router();

// Design, Edit & Relative Image Effects — optionalAuth
router.post('/design', optionalAuth, generationLimiter, designImage);
router.post('/edit', optionalAuth, generationLimiter, editImage);
router.post('/img2img', optionalAuth, generationLimiter, generateRelativeImage);
router.post('/effects/relight', optionalAuth, relightImage);
router.post('/effects/restore-face', optionalAuth, restoreFaceImage);

router.post('/fal/edit', optionalAuth, uploadFalEdit, handleFalEdit);
router.post('/fal/webhook', handleFalWebhook);
router.use('/editor', editorRoutes);

// Public endpoints
router.get('/picker', optionalAuth, getPickerItems);
router.get('/proxy', proxyImage);

// Authenticated endpoints
router.get('/history', optionalAuth, getImageHistory);
router.patch('/:id/favorite', authMiddleware, toggleFavorite);
router.delete('/:id', authMiddleware, deleteImage);

export default router;
