import express from 'express';
import {
    createFlow,
    getFlow,
    updateFlow,
    deleteFlow,
    duplicateFlow,
    listFlows,
    getFlowVersions,
    getFlowVersionDetailsHandler,
    revertFlowVersion,
    publishTemplateHandler,
    listTemplates,
    cloneTemplate,
    copilotGenerate,
    getAvailableModels,
    getAssetLineageHandler,
    getFlowLineageHandler,
    exportFlowToTimelineHandler,
    exportFlowToStoryboardHandler,
    batchRunFlowHandler,
    importStoryboardToFlowHandler,
    saveFlowOutputToVaultHandler,
    compareVersions
} from '../controllers/flowController.js';
import {
    inboundWebhookHandler,
    updateWebhookConfigHandler
} from '../controllers/flowWebhookController.js';
import {
    runFlow,
    pauseFlow,
    resumeFlow,
    cancelFlow,
    runSingleNode,
    getRunStatus,
    listFlowRuns
} from '../controllers/flowExecutionController.js';
import { authMiddleware, optionalAuth } from '../../../middlewares/authMiddleware.js';
import { generationLimiter } from '../../../middlewares/rateLimiter.js';

const router = express.Router();

// AI Copilot graph generator
router.post('/copilot', authMiddleware, copilotGenerate);

// Public / Authenticated template discovery
router.get('/templates', optionalAuth, listTemplates);
router.post('/templates/:templateId/clone', authMiddleware, cloneTemplate);

// Model discovery across providers
router.get('/models', authMiddleware, getAvailableModels);

// Asset Lineage & Provenance
router.get('/assets/:assetId/lineage', authMiddleware, getAssetLineageHandler);
router.get('/:id/lineage', authMiddleware, getFlowLineageHandler);

// Flow CRUD & Versions
router.get('/', authMiddleware, listFlows);
router.post('/', authMiddleware, createFlow);
router.get('/:id', authMiddleware, getFlow);
router.put('/:id', authMiddleware, updateFlow);
router.delete('/:id', authMiddleware, deleteFlow);
router.post('/:id/duplicate', authMiddleware, duplicateFlow);
router.get('/:id/versions', authMiddleware, getFlowVersions);
router.get('/:id/versions/:version', authMiddleware, getFlowVersionDetailsHandler);
router.post('/:id/versions/:version/revert', authMiddleware, revertFlowVersion);
router.get('/:id/versions/:v1/compare/:v2', authMiddleware, compareVersions);
router.post('/:id/publish-template', authMiddleware, publishTemplateHandler);

// Flow Execution Lifecycle
router.post('/:id/run', authMiddleware, generationLimiter, runFlow);
router.post('/run/single-node', authMiddleware, generationLimiter, runSingleNode);
router.post('/run/:runId/pause', authMiddleware, pauseFlow);
router.post('/run/:runId/resume', authMiddleware, resumeFlow);
router.post('/run/:runId/cancel', authMiddleware, cancelFlow);
router.get('/run/:runId', authMiddleware, getRunStatus);
router.get('/:id/runs', authMiddleware, listFlowRuns);

// Cross-Studio Handoffs & Batch Execution
router.post('/:id/handoff/timeline', authMiddleware, exportFlowToTimelineHandler);
router.post('/:id/handoff/storyboard', authMiddleware, exportFlowToStoryboardHandler);
router.post('/:id/batch-run', authMiddleware, generationLimiter, batchRunFlowHandler);
router.post('/:id/import-storyboard', authMiddleware, importStoryboardToFlowHandler);
router.post('/:id/save-to-vault', authMiddleware, saveFlowOutputToVaultHandler);

// Webhook Triggers & Dispatch
router.post('/:id/webhook', optionalAuth, inboundWebhookHandler);
router.post('/:id/webhook-config', authMiddleware, updateWebhookConfigHandler);

export default router;
