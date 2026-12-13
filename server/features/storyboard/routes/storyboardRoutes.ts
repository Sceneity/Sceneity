import express from 'express';
import {
    listStoryboards,
    getStoryboard,
    createStoryboard,
    updateStoryboard,
    deleteStoryboard,
    duplicateStoryboard,
    createScene,
    updateScene,
    deleteScene,
    reorderScenes,
    duplicateScene,
    createShot,
    getShots,
    updateShot,
    deleteShot,
    reorderShots,
    moveShot,
    duplicateShot,
    composePrompt,
    getShotGenerations,
    setShotActiveMedia,
    generateAiBreakdown,
    generateStory,
    generateShotMedia,
    generateShotImage,
    generateShotVideo,
    generateShotVoice,
    generateShotSfx,
    generateSceneMusic,
    batchGenerateShots,
    getGenerationJob,
    cancelGenerationJob,
    auditContinuity,
    getContinuityIssues,
    autoFixContinuity,
    fixContinuityIssue,
    listCharacters,
    createCharacter,
    updateCharacter,
    deleteCharacter,
    createCharacterOutfit,
    deleteCharacterOutfit,
    listLocations,
    createLocation,
    updateLocation,
    deleteLocation,
    createLocationVariant,
    deleteLocationVariant,
    listProps,
    createProp,
    updateProp,
    deleteProp,
    listCharacterVariants,
    createCharacterVariant,
    deleteCharacterVariant,
    listVehicles,
    createVehicle,
    deleteVehicle,
    listCreaturesAssets,
    createCreatureAsset,
    deleteCreatureAsset,
    getAnimaticTimeline,
    exportStoryboardPdf,
    exportStoryboardJson,
    importStoryboardJson,
    exportToTimeline,
    convertToFlow,
    createVersion,
    listVersions,
    planSceneShots,
    applySceneShotPlan,
    analyzeScreenplay,
    applyScreenplayAnalysis,
    getProjectCoverage,
    updateProductionStatus,
    addShotTake,
    selectShotTake,
    applyDirectorStyle,
    getCallSheet,
    exportShotListCsv,
    exportScreenplayFountain,
    importScreenplayFile,
    getScriptStructureTemplates,
    exportScreenplayPdf,
    getUniverseTimeline,
    checkVisualMatch,
    getFilmStateTimeline,
    getVfxBreakdown,
    exportPrevisPackage,
    getSoundMusicPlan,
    exportTimelineEdl,
    exportTimelineOtio,
    exportMultiPanelPdf,
    addShotComment,
    listShotComments,
    resolveShotComment,
    deleteShotComment,
    updateShotApproval,
    createReviewLink,
    getReviewLink,
    compareVersions,
    restoreVersion,
    getActivityFeed,
    checkSafetyGuardrail
} from '../controllers/storyboardController.js';
import { authMiddleware } from '../../../middlewares/authMiddleware.js';
import { generationLimiter } from '../../../middlewares/rateLimiter.js';

const router = express.Router();

// ─── 1. Storyboard CRUD ───
router.get('/', authMiddleware, listStoryboards);
router.post('/', authMiddleware, createStoryboard);
router.get('/:id', authMiddleware, getStoryboard);
router.patch('/:id', authMiddleware, updateStoryboard);
router.put('/:id', authMiddleware, updateStoryboard);
router.delete('/:id', authMiddleware, deleteStoryboard);
router.post('/:id/duplicate', authMiddleware, duplicateStoryboard);

// ─── 2. Scenes ───
router.post('/:id/scenes', authMiddleware, createScene);
router.patch('/scenes/:sceneId', authMiddleware, updateScene);
router.put('/scenes/:sceneId', authMiddleware, updateScene);
router.delete('/scenes/:sceneId', authMiddleware, deleteScene);
router.patch('/:id/scenes/reorder', authMiddleware, reorderScenes);
router.post('/:id/reorder-scenes', authMiddleware, reorderScenes);
router.post('/scenes/:sceneId/duplicate', authMiddleware, duplicateScene);

// ─── 3. Shots ───
router.post('/scenes/:sceneId/shots', authMiddleware, createShot);
router.get('/scenes/:sceneId/shots', authMiddleware, getShots);
router.patch('/shots/:shotId', authMiddleware, updateShot);
router.put('/shots/:shotId', authMiddleware, updateShot);
router.delete('/shots/:shotId', authMiddleware, deleteShot);
router.patch('/scenes/:sceneId/shots/reorder', authMiddleware, reorderShots);
router.post('/scenes/:sceneId/reorder-shots', authMiddleware, reorderShots);
router.post('/shots/:shotId/move', authMiddleware, moveShot);
router.post('/shots/:shotId/duplicate', authMiddleware, duplicateShot);
router.post('/shots/:shotId/compose-prompt', authMiddleware, composePrompt);
router.get('/shots/:shotId/generations', authMiddleware, getShotGenerations);
router.post('/shots/:shotId/set-active-media', authMiddleware, setShotActiveMedia);

// ─── 4. AI Story & Script Breakdown ───
router.post('/breakdown', authMiddleware, generationLimiter, generateAiBreakdown);
router.post('/:id/breakdown', authMiddleware, generationLimiter, generateAiBreakdown);
router.post('/:id/script/breakdown', authMiddleware, generationLimiter, generateAiBreakdown);
router.post('/story/generate', authMiddleware, generationLimiter, generateStory);
router.post('/:id/story/generate', authMiddleware, generationLimiter, generateStory);

// ─── 5. Multi-Modal AI Generation (Asynchronous Jobs) ───
router.post('/shots/:shotId/generate', authMiddleware, generationLimiter, generateShotMedia);
router.post('/shots/:id/generate/image', authMiddleware, generationLimiter, generateShotImage);
router.post('/shots/:id/generate/video', authMiddleware, generationLimiter, generateShotVideo);
router.post('/shots/:id/generate/voice', authMiddleware, generationLimiter, generateShotVoice);
router.post('/shots/:id/generate/sfx', authMiddleware, generationLimiter, generateShotSfx);
router.post('/scenes/:id/generate/music', authMiddleware, generationLimiter, generateSceneMusic);
router.post('/:id/batch-generate', authMiddleware, generationLimiter, batchGenerateShots);

router.get('/generation-jobs/:jobId', authMiddleware, getGenerationJob);
router.get('/generation/:jobId', authMiddleware, getGenerationJob);
router.post('/generation-jobs/:jobId/cancel', authMiddleware, cancelGenerationJob);
router.post('/generation/:jobId/cancel', authMiddleware, cancelGenerationJob);

// ─── 6. Continuity ───
router.post('/:id/continuity/check', authMiddleware, auditContinuity);
router.get('/:id/continuity', authMiddleware, auditContinuity);
router.get('/:id/continuity/issues', authMiddleware, getContinuityIssues);
router.post('/continuity/issues/:issueId/fix', authMiddleware, fixContinuityIssue);
router.post('/:id/continuity/auto-fix', authMiddleware, autoFixContinuity);
router.post('/:id/continuity/visual-match', authMiddleware, checkVisualMatch);
router.get('/:id/continuity/timeline', authMiddleware, getFilmStateTimeline);

// ─── 7. Bibles (Characters, Locations, Props) ───
router.get('/:id/characters', authMiddleware, listCharacters);
router.post('/:id/characters', authMiddleware, createCharacter);
router.patch('/characters/:characterId', authMiddleware, updateCharacter);
router.put('/characters/:characterId', authMiddleware, updateCharacter);
router.delete('/characters/:characterId', authMiddleware, deleteCharacter);
router.post('/characters/:characterId/outfits', authMiddleware, createCharacterOutfit);
router.delete('/characters/outfits/:outfitId', authMiddleware, deleteCharacterOutfit);

router.get('/:id/locations', authMiddleware, listLocations);
router.post('/:id/locations', authMiddleware, createLocation);
router.patch('/locations/:locationId', authMiddleware, updateLocation);
router.put('/locations/:locationId', authMiddleware, updateLocation);
router.delete('/locations/:locationId', authMiddleware, deleteLocation);
router.post('/locations/:locationId/variants', authMiddleware, createLocationVariant);
router.delete('/locations/variants/:variantId', authMiddleware, deleteLocationVariant);

router.get('/:id/props', authMiddleware, listProps);
router.post('/:id/props', authMiddleware, createProp);
router.patch('/props/:propId', authMiddleware, updateProp);
router.put('/props/:propId', authMiddleware, updateProp);
router.delete('/props/:propId', authMiddleware, deleteProp);

// Character Variants (Costumes, Damage, Age)
router.get('/characters/:characterId/variants', authMiddleware, listCharacterVariants);
router.post('/characters/:characterId/variants', authMiddleware, createCharacterVariant);
router.delete('/characters/variants/:variantId', authMiddleware, deleteCharacterVariant);

// Vehicles
router.get('/:id/vehicles', authMiddleware, listVehicles);
router.post('/:id/vehicles', authMiddleware, createVehicle);
router.delete('/vehicles/:vehicleId', authMiddleware, deleteVehicle);

// Creatures & Key Assets
router.get('/:id/creatures', authMiddleware, listCreaturesAssets);
router.post('/:id/creatures', authMiddleware, createCreatureAsset);
router.delete('/creatures/:assetId', authMiddleware, deleteCreatureAsset);

// ─── 8. Export & Handoff ───
router.post('/:id/animatic', authMiddleware, getAnimaticTimeline);
router.get('/:id/animatic', authMiddleware, getAnimaticTimeline);
router.post('/:id/export/pdf', authMiddleware, exportStoryboardPdf);
router.get('/:id/export-pdf', authMiddleware, exportStoryboardPdf);
router.post('/:id/export/json', authMiddleware, exportStoryboardJson);
router.get('/:id/export-json', authMiddleware, exportStoryboardJson);
router.post('/import/json', authMiddleware, importStoryboardJson);
router.post('/:id/handoff/timeline', authMiddleware, exportToTimeline);
router.post('/:id/export-timeline', authMiddleware, exportToTimeline);
router.post('/:id/handoff/flow', authMiddleware, convertToFlow);
router.post('/:id/convert-flow', authMiddleware, convertToFlow);

// ─── 9. Versions ───
router.get('/:id/versions', authMiddleware, listVersions);
router.post('/:id/versions', authMiddleware, createVersion);

// ─── 10. Film Production Pipeline & Shot Planning ───
router.post('/script/analyze', authMiddleware, analyzeScreenplay);
router.post('/:id/script/apply', authMiddleware, applyScreenplayAnalysis);
router.post('/:id/scenes/:sceneId/plan-shots', authMiddleware, planSceneShots);
router.post('/scenes/:sceneId/apply-shot-plan', authMiddleware, applySceneShotPlan);
router.get('/:id/coverage', authMiddleware, getProjectCoverage);
router.patch('/:id/status', authMiddleware, updateProductionStatus);
router.post('/shots/:shotId/takes', authMiddleware, addShotTake);
router.post('/shots/:shotId/takes/:takeId/select', authMiddleware, selectShotTake);

// ─── 11. Pro Auteur Director & Call Sheet Production ───
router.post('/:id/director/apply', authMiddleware, applyDirectorStyle);
router.get('/:id/call-sheet', authMiddleware, getCallSheet);
router.get('/:id/export/shot-list-csv', authMiddleware, exportShotListCsv);
router.get('/:id/export/fountain', authMiddleware, exportScreenplayFountain);

// ─── 12. Blockbuster Screenplay Import, Templates & PDF ───
router.post('/script/import', authMiddleware, importScreenplayFile);
router.get('/script/templates', authMiddleware, getScriptStructureTemplates);
router.get('/:id/export/screenplay-pdf', authMiddleware, exportScreenplayPdf);
router.get('/universes/:universeId/timeline', authMiddleware, getUniverseTimeline);

// ─── 13. Phase 5: 3D/VFX Handoff, Sound/Music & Timeline Exports ───
router.get('/:id/vfx-breakdown', authMiddleware, getVfxBreakdown);
router.get('/:id/previs', authMiddleware, exportPrevisPackage);
router.get('/:id/sound-plan', authMiddleware, getSoundMusicPlan);
router.get('/:id/export/edl', authMiddleware, exportTimelineEdl);
router.get('/:id/export/otio', authMiddleware, exportTimelineOtio);
router.get('/:id/export/multipanel-pdf', authMiddleware, exportMultiPanelPdf);
router.post('/:id/export/multipanel-pdf', authMiddleware, exportMultiPanelPdf);

// ─── 14. Phase 6: Collaboration, Comments, Approvals, Review Links & Safety ───
router.post('/:id/comments', authMiddleware, addShotComment);
router.get('/:id/comments', authMiddleware, listShotComments);
router.patch('/comments/:commentId/resolve', authMiddleware, resolveShotComment);
router.delete('/comments/:commentId', authMiddleware, deleteShotComment);
router.patch('/shots/:shotId/approval', authMiddleware, updateShotApproval);
router.post('/:id/review-links', authMiddleware, createReviewLink);
router.get('/review-links/:token', getReviewLink); // Public read-only review link
router.get('/versions/:v1Id/diff/:v2Id', authMiddleware, compareVersions);
router.post('/versions/:versionId/restore', authMiddleware, restoreVersion);
router.get('/:id/activity-feed', authMiddleware, getActivityFeed);
router.post('/safety/check-guardrail', authMiddleware, checkSafetyGuardrail);

export default router;
