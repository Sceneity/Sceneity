import express from 'express';
import { optionalAuth } from '../../../../middlewares/authMiddleware.js';
import {
    adjustImage,
    autoAdjustImage,
    deleteAllProjects,
    deleteProject,
    editImage,
    expandImage,
    getGeneratedProjects,
    getProject,
    removeBackground,
    saveProject,
    upscaleImage,
    relightImage,
    inpaintImage,
    precisionImage,
    styleTransfer,
    faceEnhance,
    colorize,
    colorBackground,
    getSurprisePrompt,
    segmentImage,
} from '../controllers/editorController.js';

const router = express.Router();

router.get('/surprise-prompt', optionalAuth, getSurprisePrompt);
router.post('/edit', optionalAuth, editImage);
router.post('/upscale', optionalAuth, upscaleImage);
router.post('/relight', optionalAuth, relightImage);
router.post('/segment', optionalAuth, segmentImage);
router.post('/adjust', optionalAuth, adjustImage);
router.post('/auto-adjust', optionalAuth, autoAdjustImage);
router.post('/expand', optionalAuth, expandImage);
router.post('/remove-background', optionalAuth, removeBackground);
router.post('/color-background', optionalAuth, colorBackground);
router.post('/inpaint', optionalAuth, inpaintImage);
router.post('/precision', optionalAuth, precisionImage);
router.post('/style-transfer', optionalAuth, styleTransfer);
router.post('/face-enhance', optionalAuth, faceEnhance);
router.post('/colorize', optionalAuth, colorize);
router.get('/generated-projects', optionalAuth, getGeneratedProjects);
router.get('/projects/:id', optionalAuth, getProject);
router.post('/projects', optionalAuth, saveProject);
router.delete('/projects/:id', optionalAuth, deleteProject);
router.delete('/projects', optionalAuth, deleteAllProjects);

export default router;




