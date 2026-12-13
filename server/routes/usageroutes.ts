/**
 * Usage Routes
 * Routes for usage tracking and analytics
 */

import express from 'express';
import { authMiddleware, requireAdmin } from '../middlewares/authMiddleware.js';
import usageController from '../controllers/usagecontroller.js';

const router = express.Router();

// All routes require authentication
router.use(authMiddleware);

// Get plan, credit, and pay-as-you-go usage summary
router.get('/summary', usageController.getUsageSummary);

// Get today's usage
router.get('/daily', usageController.getDailyUsage);

// Get usage history (last N days)
router.get('/history', usageController.getUsageHistory);

// Get detailed usage logs
router.get('/logs', usageController.getUsageLogs);

// Get usage statistics breakdown
router.get('/stats', usageController.getUsageStats);

// Log usage event (internal)
router.post('/log', usageController.logUsage);

// Admin routes
router.get('/admin/all', requireAdmin, usageController.getAllUsersUsage);
router.get('/admin/guests', requireAdmin, usageController.getGuestUsage);

export default router;

