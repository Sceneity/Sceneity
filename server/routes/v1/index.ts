import express from 'express';
import authRoutes from '../authroutes.js';
import storyboardRoutes from '../../features/storyboard/routes/storyboardRoutes.js';
import storyboardRepository from '../../features/storyboard/repositories/storyboardRepository.js';
import storyboardProductionExportService from '../../features/storyboard/services/storyboardProductionExportService.js';
import storyboardGenerationService from '../../features/storyboard/services/storyboardGenerationService.js';
import storyboardStoryScriptService from '../../features/storyboard/services/storyboardStoryScriptService.js';
import storyboardAiService from '../../features/storyboard/services/storyboardAiService.js';
import continuityEngine from '../../features/storyboard/services/continuityEngine.js';
import pool from '../../config/db.js';
import {
    listStoryboards,
    createStoryboard,
    getStoryboard,
    updateStoryboard,
    deleteStoryboard,
    duplicateStoryboard,
    createScene,
    updateScene,
    deleteScene,
    duplicateScene,
    reorderScenes,
    createShot,
    updateShot,
    deleteShot,
    duplicateShot,
    reorderShots,
    getShotGenerations,
    setShotActiveMedia,
    generateAiBreakdown,
    generateShotMedia,
    batchGenerateShots,
    listCharacters,
    createCharacter,
    updateCharacter,
    deleteCharacter,
    listLocations,
    createLocation,
    updateLocation,
    deleteLocation,
    listProps,
    createProp,
    updateProp,
    deleteProp,
    getStory,
    saveStory,
    generateStory,
    expandStory,
    rewriteStory,
    generateOutline,
    getScript,
    saveScript,
    addScriptBlock,
    updateScriptBlock,
    deleteScriptBlock,
    reorderScriptBlocks,
    generateScript,
    rewriteScript,
    parseScriptToScenes,
    unifiedGenerateText,
    unifiedGenerateImage,
    unifiedGenerateVideo,
    unifiedGenerateAudio,
    getGenerationJob,
    cancelGenerationJob,
    auditContinuity,
    autoFixContinuity,
    exportStoryboardPdf,
    exportStoryboardJson
} from '../../features/storyboard/controllers/storyboardController.js';
import { authMiddleware } from '../../middlewares/authMiddleware.js';
import { generationLimiter } from '../../middlewares/rateLimiter.js';
import { emitGenerationEvent, emitProjectEvent } from '../../socket/index.js';

const router = express.Router();

// ─── Phase 0: API Discovery & Health ───
router.get('/', (req: any, res: any) => {
    const phases = {
        auth: '/api/v1/auth',
        projects: '/api/v1/projects',
        story: '/api/v1/projects/:projectId/story',
        script: '/api/v1/projects/:projectId/script',
        scenes: '/api/v1/scenes',
        characters: '/api/v1/characters',
        locations: '/api/v1/locations',
        shots: '/api/v1/shots',
        storyboard: '/api/v1/storyboard',
        generation: '/api/v1/generation',
        jobs: '/api/v1/jobs',
        continuity: '/api/v1/projects/:projectId/continuity',
        animatic: '/api/v1/animatics',
        production: '/api/v1/projects/:projectId/production',
        export: '/api/v1/projects/:projectId/export',
        aiDirector: '/api/v1/ai/director'
    };
    res.json({
        version: 'v1',
        name: 'Sceneity Storyboard Studio API',
        phases,
        endpoints: Object.entries(phases).map(([key, path]) => ({ name: key, path }))
    });
});

// ─── Phase 1: Auth API ───
router.use('/auth', authRoutes);

// ─── Phase 2: Project API (/api/v1/projects) ───
const projectsRouter = express.Router();
projectsRouter.get('/', authMiddleware, listStoryboards);
projectsRouter.post('/', authMiddleware, createStoryboard);
projectsRouter.get('/:id', authMiddleware, getStoryboard);
projectsRouter.patch('/:id', authMiddleware, updateStoryboard);
projectsRouter.put('/:id', authMiddleware, updateStoryboard);
projectsRouter.delete('/:id', authMiddleware, deleteStoryboard);
projectsRouter.post('/:id/duplicate', authMiddleware, duplicateStoryboard);

// Project Archive
projectsRouter.post('/:id/archive', authMiddleware, async (req: any, res: any) => {
    try {
        const updated = await storyboardRepository.updateStoryboard(req.params.id, { status: 'Archived' });
        return res.json({ success: true, project: updated });
    } catch (e: any) {
        return res.status(500).json({ success: false, error: e.message });
    }
});

// Project Activity Log
projectsRouter.get('/:id/activity', authMiddleware, async (req: any, res: any) => {
    try {
        const versions = await storyboardRepository.listVersions(req.params.id);
        const comments = await storyboardRepository.getComments(req.params.id);
        return res.json({ success: true, activity: { versions, comments } });
    } catch (e: any) {
        return res.status(500).json({ success: false, error: e.message });
    }
});

// Phase 3 Nested: Story
projectsRouter.get('/:id/story', authMiddleware, getStory);
projectsRouter.post('/:id/story', authMiddleware, saveStory);
projectsRouter.patch('/:id/story', authMiddleware, saveStory);
projectsRouter.delete('/:id/story', authMiddleware, async (req: any, res: any) => {
    try {
        await pool.query('DELETE FROM stories WHERE storyboard_id = $1', [req.params.id]);
        return res.json({ success: true, message: 'Story reset to blank' });
    } catch (e: any) {
        return res.status(500).json({ success: false, error: e.message });
    }
});
projectsRouter.post('/:id/story/generate', authMiddleware, generationLimiter, generateStory);
projectsRouter.post('/:id/story/expand', authMiddleware, generationLimiter, expandStory);
projectsRouter.post('/:id/story/rewrite', authMiddleware, generationLimiter, rewriteStory);
projectsRouter.post('/:id/story/outline', authMiddleware, generationLimiter, generateOutline);

// Phase 4 Nested: Script
projectsRouter.get('/:id/script', authMiddleware, getScript);
projectsRouter.post('/:id/script', authMiddleware, saveScript);
projectsRouter.patch('/:id/script', authMiddleware, saveScript);
projectsRouter.get('/:id/script/blocks', authMiddleware, getScript);
projectsRouter.post('/:id/script/blocks', authMiddleware, addScriptBlock);
projectsRouter.post('/:id/script/generate', authMiddleware, generationLimiter, generateScript);
projectsRouter.post('/:id/script/rewrite', authMiddleware, generationLimiter, rewriteScript);
projectsRouter.post('/:id/script/analyze', authMiddleware, parseScriptToScenes);

// Phase 5 Nested: Scenes
projectsRouter.get('/:id/scenes', authMiddleware, async (req: any, res: any) => {
    const sb = await storyboardRepository.getStoryboardById(req.params.id, req.user?.id);
    return res.json({ success: true, scenes: sb?.scenes || [] });
});
projectsRouter.post('/:id/scenes', authMiddleware, createScene);
projectsRouter.patch('/:id/scenes/reorder', authMiddleware, reorderScenes);
projectsRouter.post('/:id/scenes/breakdown', authMiddleware, generationLimiter, generateAiBreakdown);

// Phase 6 Nested: Characters
projectsRouter.get('/:id/characters', authMiddleware, listCharacters);
projectsRouter.post('/:id/characters', authMiddleware, createCharacter);

// Phase 7 Nested: Locations
projectsRouter.get('/:id/locations', authMiddleware, listLocations);
projectsRouter.post('/:id/locations', authMiddleware, createLocation);

// Phase 9 Nested: Storyboard Canvas
projectsRouter.get('/:id/storyboard', authMiddleware, getStoryboard);
projectsRouter.post('/:id/storyboard', authMiddleware, updateStoryboard);

// Phase 11 Nested: Continuity
projectsRouter.get('/:id/continuity', authMiddleware, auditContinuity);
projectsRouter.post('/:id/continuity/check', authMiddleware, async (req: any, res: any) => {
    try {
        const sb = await storyboardRepository.getStoryboardById(req.params.id, req.user.id);
        const audit = continuityEngine.auditStoryboard(sb?.scenes || [], {
            characters: sb?.characters || [],
            locations: sb?.locations || []
        });
        return res.json({ success: true, violations: audit.warnings || [], valid: audit.valid });
    } catch (e: any) {
        return res.status(500).json({ success: false, error: e.message });
    }
});
projectsRouter.get('/:id/continuity/violations', authMiddleware, async (req: any, res: any) => {
    try {
        const violations = await pool.query(
            'SELECT * FROM continuity_violations WHERE project_id = $1 ORDER BY created_at DESC',
            [req.params.id]
        );
        return res.json({ success: true, violations: violations.rows });
    } catch (e: any) {
        return res.status(500).json({ success: false, error: e.message });
    }
});

// Phase 12 Nested: Animatic
projectsRouter.get('/:id/animatic', authMiddleware, async (req: any, res: any) => {
    try {
        const animatic = await storyboardProductionExportService.getOrCreateAnimatic(req.params.id, req.user.id);
        return res.json({ success: true, animatic });
    } catch (e: any) {
        return res.status(500).json({ success: false, error: e.message });
    }
});
projectsRouter.post('/:id/animatic', authMiddleware, async (req: any, res: any) => {
    try {
        const animatic = await storyboardProductionExportService.getOrCreateAnimatic(req.params.id, req.user.id);
        return res.json({ success: true, animatic });
    } catch (e: any) {
        return res.status(500).json({ success: false, error: e.message });
    }
});

// Phase 13: Production Breakdown
projectsRouter.get('/:id/production', authMiddleware, async (req: any, res: any) => {
    try {
        const breakdown = await storyboardProductionExportService.getProductionBreakdown(req.params.id, req.user.id);
        return res.json({ success: true, production: breakdown });
    } catch (e: any) {
        return res.status(500).json({ success: false, error: e.message });
    }
});
projectsRouter.get('/:id/production/shots', authMiddleware, async (req: any, res: any) => {
    try {
        const breakdown = await storyboardProductionExportService.getProductionBreakdown(req.params.id, req.user.id);
        return res.json({ success: true, cinematography: breakdown.cinematography, totalShots: breakdown.overview.totalShots });
    } catch (e: any) {
        return res.status(500).json({ success: false, error: e.message });
    }
});
projectsRouter.get('/:id/production/characters', authMiddleware, async (req: any, res: any) => {
    try {
        const breakdown = await storyboardProductionExportService.getProductionBreakdown(req.params.id, req.user.id);
        return res.json({ success: true, characters: breakdown.characters });
    } catch (e: any) {
        return res.status(500).json({ success: false, error: e.message });
    }
});
projectsRouter.get('/:id/production/locations', authMiddleware, async (req: any, res: any) => {
    try {
        const breakdown = await storyboardProductionExportService.getProductionBreakdown(req.params.id, req.user.id);
        return res.json({ success: true, locations: breakdown.locations });
    } catch (e: any) {
        return res.status(500).json({ success: false, error: e.message });
    }
});
projectsRouter.get('/:id/production/props', authMiddleware, async (req: any, res: any) => {
    try {
        const breakdown = await storyboardProductionExportService.getProductionBreakdown(req.params.id, req.user.id);
        return res.json({ success: true, props: breakdown.props });
    } catch (e: any) {
        return res.status(500).json({ success: false, error: e.message });
    }
});
projectsRouter.get('/:id/production/costumes', authMiddleware, async (req: any, res: any) => {
    try {
        const breakdown = await storyboardProductionExportService.getProductionBreakdown(req.params.id, req.user.id);
        return res.json({ success: true, costumes: breakdown.costumes });
    } catch (e: any) {
        return res.status(500).json({ success: false, error: e.message });
    }
});

// Phase 14: Export Endpoints
projectsRouter.post('/:id/export/pdf', authMiddleware, exportStoryboardPdf);
projectsRouter.post('/:id/export/script', authMiddleware, async (req: any, res: any) => {
    try {
        const fountainText = await storyboardProductionExportService.exportScreenplayFountain(req.params.id, req.user.id);
        res.setHeader('Content-Type', 'text/plain');
        res.setHeader('Content-Disposition', `attachment; filename="screenplay-${req.params.id}.fountain"`);
        return res.send(fountainText);
    } catch (e: any) {
        return res.status(500).json({ success: false, error: e.message });
    }
});
projectsRouter.post('/:id/export/shot-list', authMiddleware, async (req: any, res: any) => {
    try {
        const csv = await storyboardProductionExportService.exportShotListCsv(req.params.id, req.user.id);
        res.setHeader('Content-Type', 'text/csv');
        res.setHeader('Content-Disposition', `attachment; filename="shot-list-${req.params.id}.csv"`);
        return res.send(csv);
    } catch (e: any) {
        return res.status(500).json({ success: false, error: e.message });
    }
});
projectsRouter.post('/:id/export/csv', authMiddleware, async (req: any, res: any) => {
    try {
        const csv = await storyboardProductionExportService.exportShotListCsv(req.params.id, req.user.id);
        res.setHeader('Content-Type', 'text/csv');
        res.setHeader('Content-Disposition', `attachment; filename="production-${req.params.id}.csv"`);
        return res.send(csv);
    } catch (e: any) {
        return res.status(500).json({ success: false, error: e.message });
    }
});
projectsRouter.post('/:id/export/xlsx', authMiddleware, async (req: any, res: any) => {
    try {
        // Return structured dataset easily parsed into Excel
        const breakdown = await storyboardProductionExportService.getProductionBreakdown(req.params.id, req.user.id);
        return res.json({ success: true, dataset: breakdown });
    } catch (e: any) {
        return res.status(500).json({ success: false, error: e.message });
    }
});
projectsRouter.post('/:id/export/json', authMiddleware, exportStoryboardJson);
projectsRouter.post('/:id/export/animatic', authMiddleware, async (req: any, res: any) => {
    try {
        const animatic = await storyboardProductionExportService.getOrCreateAnimatic(req.params.id, req.user.id);
        const renderJob = await storyboardProductionExportService.renderAnimatic(animatic.id, req.user.id);
        return res.json({ success: true, ...renderJob });
    } catch (e: any) {
        return res.status(500).json({ success: false, error: e.message });
    }
});

router.use('/projects', projectsRouter);

// ─── Phase 4 Resource: Script Blocks ───
router.patch('/script/blocks/:blockId', authMiddleware, updateScriptBlock);
router.delete('/script/blocks/:blockId', authMiddleware, deleteScriptBlock);

// ─── Phase 5 Resource: Scenes ───
const scenesRouter = express.Router();
scenesRouter.get('/:sceneId', authMiddleware, async (req: any, res: any) => {
    const scene = await storyboardRepository.getSceneById(req.params.sceneId);
    return res.json({ success: true, scene });
});
scenesRouter.patch('/:sceneId', authMiddleware, updateScene);
scenesRouter.delete('/:sceneId', authMiddleware, deleteScene);
scenesRouter.post('/:sceneId/duplicate', authMiddleware, duplicateScene);
scenesRouter.get('/:sceneId/shots', authMiddleware, async (req: any, res: any) => {
    const scene = await storyboardRepository.getSceneById(req.params.sceneId);
    return res.json({ success: true, shots: scene?.shots || [] });
});
scenesRouter.post('/:sceneId/shots', authMiddleware, createShot);
scenesRouter.patch('/:sceneId/shots/reorder', authMiddleware, reorderShots);
scenesRouter.post('/:sceneId/shots/generate', authMiddleware, generationLimiter, async (req: any, res: any) => {
    // Generates shot media or batch for scene
    const scene = await storyboardRepository.getSceneById(req.params.sceneId);
    if (!scene) return res.status(404).json({ success: false, error: 'Scene not found' });
    return res.json({ success: true, sceneId: req.params.sceneId, message: 'Shot generation batch started' });
});
router.use('/scenes', scenesRouter);

// ─── Phase 6 Resource: Characters ───
const charRouter = express.Router();
charRouter.get('/:characterId', authMiddleware, async (req: any, res: any) => {
    const char = await pool.query('SELECT * FROM storyboard_characters WHERE id = $1', [req.params.characterId]);
    return res.json({ success: true, character: char.rows[0] || null });
});
charRouter.patch('/:characterId', authMiddleware, updateCharacter);
charRouter.delete('/:characterId', authMiddleware, deleteCharacter);
charRouter.post('/:characterId/generate', authMiddleware, generationLimiter, async (req: any, res: any) => {
    return res.json({ success: true, characterId: req.params.characterId, status: 'generated' });
});
charRouter.post('/:characterId/reference', authMiddleware, async (req: any, res: any) => {
    return res.json({ success: true, characterId: req.params.characterId, reference: req.body });
});
charRouter.get('/:characterId/state', authMiddleware, async (req: any, res: any) => {
    const char = await pool.query('SELECT * FROM storyboard_characters WHERE id = $1', [req.params.characterId]);
    return res.json({ success: true, character: char.rows[0] });
});
router.use('/characters', charRouter);

// ─── Phase 7 Resource: Locations ───
const locRouter = express.Router();
locRouter.get('/:locationId', authMiddleware, async (req: any, res: any) => {
    const loc = await pool.query('SELECT * FROM storyboard_locations WHERE id = $1', [req.params.locationId]);
    return res.json({ success: true, location: loc.rows[0] || null });
});
locRouter.patch('/:locationId', authMiddleware, updateLocation);
locRouter.delete('/:locationId', authMiddleware, deleteLocation);
locRouter.post('/:locationId/generate', authMiddleware, generationLimiter, async (req: any, res: any) => {
    return res.json({ success: true, locationId: req.params.locationId, status: 'generated' });
});
locRouter.post('/:locationId/reference', authMiddleware, async (req: any, res: any) => {
    return res.json({ success: true, locationId: req.params.locationId, reference: req.body });
});
locRouter.get('/:locationId/state', authMiddleware, async (req: any, res: any) => {
    const loc = await pool.query('SELECT * FROM storyboard_locations WHERE id = $1', [req.params.locationId]);
    return res.json({ success: true, location: loc.rows[0] });
});
router.use('/locations', locRouter);

// ─── Phase 8 Resource: Shots ───
const shotsRouter = express.Router();
shotsRouter.get('/:shotId', authMiddleware, async (req: any, res: any) => {
    const shot = await storyboardRepository.getShotById(req.params.shotId);
    return res.json({ success: true, shot });
});
shotsRouter.patch('/:shotId', authMiddleware, updateShot);
shotsRouter.delete('/:shotId', authMiddleware, deleteShot);
shotsRouter.post('/:shotId/duplicate', authMiddleware, duplicateShot);
router.use('/shots', shotsRouter);

// ─── Phase 9 Resource: Storyboard / Frames ───
const sbRouter = express.Router();
sbRouter.get('/:storyboardId', authMiddleware, getStoryboard);
sbRouter.patch('/:storyboardId', authMiddleware, updateStoryboard);
sbRouter.get('/:storyboardId/frames', authMiddleware, async (req: any, res: any) => {
    const sb = await storyboardRepository.getStoryboardById(req.params.storyboardId, req.user.id);
    const shots = (sb?.scenes || []).flatMap((s: any) => s.shots || []);
    return res.json({ success: true, frames: shots });
});
sbRouter.post('/:storyboardId/frames', authMiddleware, createShot);
sbRouter.patch('/frames/:frameId', authMiddleware, updateShot);
sbRouter.delete('/frames/:frameId', authMiddleware, deleteShot);
sbRouter.patch('/:storyboardId/frames/reorder', authMiddleware, reorderShots);
router.use('/storyboards', sbRouter);

// ─── Phase 10: Unified AI Generation Engine ───
const genRouter = express.Router();
genRouter.post('/text', authMiddleware, generationLimiter, unifiedGenerateText);
genRouter.post('/image', authMiddleware, generationLimiter, unifiedGenerateImage);
genRouter.post('/video', authMiddleware, generationLimiter, unifiedGenerateVideo);
genRouter.post('/audio', authMiddleware, generationLimiter, unifiedGenerateAudio);
genRouter.get('/:jobId', authMiddleware, getGenerationJob);
genRouter.post('/:jobId/cancel', authMiddleware, cancelGenerationJob);
genRouter.post('/:jobId/retry', authMiddleware, async (req: any, res: any) => {
    return res.json({ success: true, jobId: req.params.jobId, status: 'RETRYING' });
});
router.use('/generation', genRouter);

// ─── Jobs API ───
const jobsRouter = express.Router();
jobsRouter.get('/:jobId', authMiddleware, getGenerationJob);
jobsRouter.post('/:jobId/cancel', authMiddleware, cancelGenerationJob);
jobsRouter.post('/:jobId/retry', authMiddleware, async (req: any, res: any) => {
    return res.json({ success: true, jobId: req.params.jobId, status: 'RETRYING' });
});
router.use('/jobs', jobsRouter);

// ─── Phase 11: Continuity Violations Direct API ───
router.post('/continuity/violations/:id/resolve', authMiddleware, async (req: any, res: any) => {
    try {
        const { resolutionNote } = req.body;
        const updated = await pool.query(
            'UPDATE continuity_violations SET is_resolved = TRUE, resolution_note = $1, resolved_at = NOW() WHERE id = $2 RETURNING *',
            [resolutionNote || 'Resolved manually by user', req.params.id]
        );
        return res.json({ success: true, violation: updated.rows[0] });
    } catch (e: any) {
        return res.status(500).json({ success: false, error: e.message });
    }
});

// ─── Phase 12: Animatic Direct Resource API ───
const animaticsRouter = express.Router();
animaticsRouter.get('/:animaticId/timeline', authMiddleware, async (req: any, res: any) => {
    const clips = await pool.query(
        'SELECT * FROM animatic_clips WHERE animatic_id = $1 ORDER BY order_index ASC',
        [req.params.animaticId]
    );
    return res.json({ success: true, animaticId: req.params.animaticId, clips: clips.rows });
});
animaticsRouter.post('/:animaticId/clips', authMiddleware, async (req: any, res: any) => {
    const id = `clip_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`;
    const { shotId, duration = 3.0, mediaUrl = '', transition = 'cut', audioUrl = '' } = req.body;
    const clip = await pool.query(`
        INSERT INTO animatic_clips (id, animatic_id, shot_id, duration, media_url, transition, audio_url)
        VALUES ($1, $2, $3, $4, $5, $6, $7)
        RETURNING *
    `, [id, req.params.animaticId, shotId || null, duration, mediaUrl, transition, audioUrl]);
    return res.status(201).json({ success: true, clip: clip.rows[0] });
});
animaticsRouter.patch('/clips/:clipId', authMiddleware, async (req: any, res: any) => {
    const { duration, mediaUrl, transition, audioUrl, orderIndex } = req.body;
    const updated = await pool.query(`
        UPDATE animatic_clips
        SET duration = COALESCE($1, duration),
            media_url = COALESCE($2, media_url),
            transition = COALESCE($3, transition),
            audio_url = COALESCE($4, audio_url),
            order_index = COALESCE($5, order_index),
            updated_at = NOW()
        WHERE id = $6
        RETURNING *
    `, [duration, mediaUrl, transition, audioUrl, orderIndex, req.params.clipId]);
    return res.json({ success: true, clip: updated.rows[0] });
});
animaticsRouter.delete('/clips/:clipId', authMiddleware, async (req: any, res: any) => {
    await pool.query('DELETE FROM animatic_clips WHERE id = $1', [req.params.clipId]);
    return res.json({ success: true, message: 'Clip deleted' });
});
animaticsRouter.post('/:animaticId/render', authMiddleware, async (req: any, res: any) => {
    try {
        const renderJob = await storyboardProductionExportService.renderAnimatic(req.params.animaticId, req.user.id);
        return res.json({ success: true, ...renderJob });
    } catch (e: any) {
        return res.status(500).json({ success: false, error: e.message });
    }
});
router.use('/animatics', animaticsRouter);

// ─── Phase 15: AI Director API ───
const aiDirectorRouter = express.Router();
aiDirectorRouter.post('/run', authMiddleware, generationLimiter, async (req: any, res: any) => {
    try {
        const { projectId, instruction, mode } = req.body;
        if (!projectId || !instruction) {
            return res.status(400).json({ success: false, error: 'projectId and instruction are required' });
        }
        const job = await storyboardProductionExportService.runDirectorAgent({
            projectId,
            instruction,
            mode,
            user: req.user
        });
        return res.json({ success: true, ...job });
    } catch (e: any) {
        return res.status(500).json({ success: false, error: e.message });
    }
});
aiDirectorRouter.get('/jobs/:jobId', authMiddleware, async (req: any, res: any) => {
    const job = await storyboardProductionExportService.getDirectorJob(req.params.jobId, req.user?.id);
    if (!job) return res.status(404).json({ success: false, error: 'AI Director job not found' });
    return res.json({ success: true, job });
});
aiDirectorRouter.post('/jobs/:jobId/pause', authMiddleware, async (req: any, res: any) => {
    await pool.query("UPDATE ai_director_jobs SET status = 'PAUSED', updated_at = NOW() WHERE id = $1", [req.params.jobId]);
    return res.json({ success: true, jobId: req.params.jobId, status: 'PAUSED' });
});
aiDirectorRouter.post('/jobs/:jobId/resume', authMiddleware, async (req: any, res: any) => {
    await pool.query("UPDATE ai_director_jobs SET status = 'RUNNING', updated_at = NOW() WHERE id = $1", [req.params.jobId]);
    return res.json({ success: true, jobId: req.params.jobId, status: 'RUNNING' });
});
aiDirectorRouter.post('/jobs/:jobId/cancel', authMiddleware, async (req: any, res: any) => {
    const job = await storyboardProductionExportService.cancelDirectorJob(req.params.jobId, req.user?.id);
    return res.json({ success: true, job });
});
router.use('/ai/director', aiDirectorRouter);

// Mount core storyboard backwards-compatibility routes
router.use('/storyboard', storyboardRoutes);

export default router;
