/**
 * Feedback Routes
 * Routes for user feedback and error logging
 */

import express from 'express';
import { authMiddleware, optionalAuth, requireAdmin } from '../middlewares/authMiddleware.js';
import feedbackController from '../controllers/feedbackcontroller.js';

const router = express.Router();

// Submit feedback (authenticated users)
router.post('/', authMiddleware, feedbackController.submitFeedback);

// Get user's own feedback history
router.get('/my', authMiddleware, feedbackController.getUserFeedback);

// Log an error (optional auth - can be from anonymous users)
router.post('/error', optionalAuth, feedbackController.logError);

// Admin routes
router.get('/all', authMiddleware, requireAdmin, feedbackController.getAllFeedback);
router.get('/errors', authMiddleware, requireAdmin, feedbackController.getErrorLogs);
router.delete('/errors/clear', authMiddleware, requireAdmin, feedbackController.clearOldErrorLogs);

export default router;
