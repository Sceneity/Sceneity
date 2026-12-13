import express from 'express';
import musicController from '../controllers/musicController.js';
import { apiLimiter, generationLimiter } from '../middleware/rateLimiter.js';
// import { requireAuth } from '../middleware/auth.middleware.js'; // Assuming auth middleware exists

const router = express.Router();

// Apply apiLimiter to all routes in this router
router.use(apiLimiter);

// Endpoint to start a new music generation
// router.post('/generate', requireAuth, generationLimiter, musicController.generate);
router.post('/generate', generationLimiter, musicController.generate); // Removed auth for demonstration

// Webhook endpoint to receive provider updates
router.post('/webhook/:providerName', express.json(), musicController.providerWebhook);

export default router;
