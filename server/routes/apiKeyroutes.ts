/**
 * API Keys Routes
 * Routes for managing user API keys
 */

import express from 'express';
import { authMiddleware } from '../middlewares/authMiddleware.js';
import apiKeyController from '../controllers/apiKeycontroller.js';

const router = express.Router();

// All routes require authentication
router.use(authMiddleware);

// Get all API keys
router.get('/', apiKeyController.getApiKeys);

// Create a new API key
router.post('/', apiKeyController.createApiKey);

// Update an API key
router.put('/:keyId', apiKeyController.updateApiKey);

// Delete an API key
router.delete('/:keyId', apiKeyController.deleteApiKey);

export default router;
