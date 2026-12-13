import express from 'express';
import { getGuests, deleteGuest } from '../../controllers/admin/admincontroller.js';
import userController from '../../controllers/admin/usercontroller.js';
import { designImage } from '../../features/image/controllers/generationController.js';
import { generateAudio, generateSoundEffect, generateVoiceover } from '../../features/audio/controllers/generationController.js';
import { getVoices } from '../../features/audio/controllers/voiceController.js';
import { authMiddleware, requireAdmin } from '../../middlewares/authMiddleware.js';

const router = express.Router();

// All admin routes require admin authentication
router.use(authMiddleware, requireAdmin);

// User Management
router.get('/users', userController.getAllUsers);
router.get('/users/:userId', userController.getUserDetails);
router.put('/users/:userId/profile', userController.updateUserProfile);
router.put('/users/:userId/role', userController.updateUserRole);
router.put('/users/:userId/plan', userController.updateUserPlan);
router.put('/users/:userId/credits', userController.updateUserCredits);
router.put('/users/:userId/status', userController.updateUserStatus);
router.post('/users/:userId/reset-usage', userController.resetUserUsage);
router.delete('/users/:userId', userController.deleteUser);

// Guest Management
router.get('/guests', getGuests);
router.delete('/guests/:id', deleteGuest);

// AI Management
router.get('/ai/chats', userController.getAllChats);
router.get('/ai/models', userController.getModelConfigs);
router.put('/ai/models/:modelId', userController.updateModelConfig);

// Video & Image Jobs
router.get('/jobs/video', userController.getVideoJobs);
router.get('/jobs/image', userController.getImageJobs);
router.get('/images', userController.getImageJobs);
router.post('/images/generate', designImage);
router.get('/audio', userController.getAudioJobs);
router.get('/audio/voices', getVoices);
router.post('/audio/generate/music', generateAudio);
router.post('/audio/generate/voice', generateVoiceover);
router.post('/audio/generate/sound-effect', generateSoundEffect);

// Billing & Analytics
router.get('/dashboard', userController.getControlCenter);
router.get('/control-center', userController.getControlCenter);
router.get('/billing/stats', userController.getBillingStats);
router.get('/billing/transactions', userController.getTransactions);
router.get('/billing/subscriptions', userController.getBillingSubscriptions);
router.get('/billing/export', userController.exportBillingCsv);
router.get('/analytics/dashboard', userController.getDashboardAnalytics);
router.get('/credits/center', userController.getCreditCenter);
router.post('/credits/users/:userId/adjust', userController.adjustUserCredits);

// Moderation
router.get('/moderation/logs', userController.getModerationLogs);
router.delete('/moderation/logs/:id', userController.deleteModerationLog);
router.post('/moderation/ban-ip', userController.banIP);
router.get('/moderation/banned-ips', userController.getBannedIPs);
router.delete('/moderation/banned-ips/:ip', userController.unbanIP);

// Storage Management
router.get('/storage/files', userController.getStorageFiles);
router.delete('/storage/files/:filename', userController.deleteStorageFile);

// Plugins & Workflows
router.get('/plugins', userController.getPlugins);
router.post('/plugins', userController.addPlugin);
router.put('/plugins/:pluginId', userController.updatePlugin);

// Support, notifications, audit, and super admin
router.get('/support/center', userController.getSupportCenter);
router.post('/notifications/send', userController.sendAdminNotification);
router.get('/audit/center', userController.getAuditCenter);
router.get('/admins/center', userController.getAdminAccounts);

// Dev Tools
router.get('/logs/api', userController.getAPILogs);
router.get('/health', userController.getSystemHealth);

export default router;
