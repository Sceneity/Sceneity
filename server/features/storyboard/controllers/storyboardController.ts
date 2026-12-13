import storyboardService from '../services/storyboardService.js';
import sceneService from '../services/sceneService.js';
import shotService from '../services/shotService.js';
import bibleService from '../services/bibleService.js';
import breakdownService from '../services/breakdownService.js';
import continuityService from '../continuity/continuityService.js';
import generationService from '../services/generationService.js';
import exportService from '../services/exportService.js';
import generationRepository from '../repositories/generationRepository.js';
import shotRepository from '../repositories/shotRepository.js';
import storyboardRepository from '../repositories/storyboardRepository.js';
import storyboardStoryScriptService from '../services/storyboardStoryScriptService.js';
import storyboardAiService from '../services/storyboardAiService.js';
import shotPlanningService from '../services/shotPlanningService.js';
import scriptAnalysisService from '../services/scriptAnalysisService.js';
import coverageService from '../services/coverageService.js';
import { StoryboardProductionExportService } from '../services/storyboardProductionExportService.js';
import storyboardScreenplayParser from '../services/storyboardScreenplayParser.js';
import storyboardScreenplayPdfService from '../services/storyboardScreenplayPdfService.js';
import visualMatchService from '../services/visualMatchService.js';
import vfxHandoffService from '../services/vfxHandoffService.js';
import soundMusicService from '../services/soundMusicService.js';
import timelineExportService from '../services/timelineExportService.js';
import collaborationService from '../services/collaborationService.js';
import copyrightGuardrailService from '../services/copyrightGuardrailService.js';

const productionExportService = new StoryboardProductionExportService();

// ─── Storyboard Handlers ───
export async function createStoryboard(req: any, res: any) {
    try {
        const sb = await storyboardService.createStoryboard(req.body, req.user);
        res.status(201).json(sb);
    } catch (err: any) {
        res.status(500).json({ error: err.message });
    }
}

export async function listStoryboards(req: any, res: any) {
    try {
        const list = await storyboardService.listStoryboards(req.user, req.query);
        res.json(list);
    } catch (err: any) {
        res.status(500).json({ error: err.message });
    }
}

export async function getStoryboard(req: any, res: any) {
    try {
        const id = req.params.id;
        const sb = await storyboardService.getStoryboard(id);
        res.json(sb);
    } catch (err: any) {
        res.status(err.status || 500).json({ error: err.message });
    }
}

export async function updateStoryboard(req: any, res: any) {
    try {
        const id = req.params.id;
        const updated = await storyboardService.updateStoryboard(id, req.body);
        res.json(updated);
    } catch (err: any) {
        res.status(500).json({ error: err.message });
    }
}

export async function deleteStoryboard(req: any, res: any) {
    try {
        const id = req.params.id;
        const deleted = await storyboardService.deleteStoryboard(id);
        res.json({ success: true, deleted });
    } catch (err: any) {
        res.status(500).json({ error: err.message });
    }
}

export async function duplicateStoryboard(req: any, res: any) {
    try {
        const id = req.params.id;
        const dup = await storyboardService.duplicateStoryboard(id, req.user);
        res.status(201).json(dup);
    } catch (err: any) {
        res.status(500).json({ error: err.message });
    }
}

// ─── Scene Handlers ───
export async function createScene(req: any, res: any) {
    try {
        const storyboardId = req.params.id || req.body.storyboardId;
        const sc = await sceneService.createScene(storyboardId, req.body);
        res.status(201).json(sc);
    } catch (err: any) {
        res.status(500).json({ error: err.message });
    }
}

export async function updateScene(req: any, res: any) {
    try {
        const sceneId = req.params.sceneId || req.params.id;
        const sc = await sceneService.updateScene(sceneId, req.body);
        res.json(sc);
    } catch (err: any) {
        res.status(500).json({ error: err.message });
    }
}

export async function deleteScene(req: any, res: any) {
    try {
        const sceneId = req.params.sceneId || req.params.id;
        const sc = await sceneService.deleteScene(sceneId);
        res.json({ success: true, scene: sc });
    } catch (err: any) {
        res.status(500).json({ error: err.message });
    }
}

export async function reorderScenes(req: any, res: any) {
    try {
        const storyboardId = req.params.id;
        const { sceneOrderIds, sceneIds } = req.body;
        await sceneService.reorderScenes(storyboardId, sceneOrderIds || sceneIds || []);
        res.json({ success: true });
    } catch (err: any) {
        res.status(500).json({ error: err.message });
    }
}

export async function duplicateScene(req: any, res: any) {
    try {
        const sceneId = req.params.sceneId || req.params.id;
        const sc = await sceneService.duplicateScene(sceneId);
        res.status(201).json(sc);
    } catch (err: any) {
        res.status(500).json({ error: err.message });
    }
}

// ─── Shot Handlers ───
export async function createShot(req: any, res: any) {
    try {
        const sceneId = req.params.sceneId || req.body.sceneId;
        const shot = await shotService.createShot(sceneId, req.body);
        res.status(201).json(shot);
    } catch (err: any) {
        res.status(500).json({ error: err.message });
    }
}

export async function getShots(req: any, res: any) {
    try {
        const sceneId = req.params.sceneId;
        const shots = await (shotService as any).getShots(sceneId);
        res.json(shots);
    } catch (err: any) {
        res.status(500).json({ error: err.message });
    }
}

export async function updateShot(req: any, res: any) {
    try {
        const shotId = req.params.shotId || req.params.id;
        const shot = await shotService.updateShot(shotId, req.body);
        res.json(shot);
    } catch (err: any) {
        res.status(500).json({ error: err.message });
    }
}

export async function deleteShot(req: any, res: any) {
    try {
        const shotId = req.params.shotId || req.params.id;
        const shot = await shotService.deleteShot(shotId);
        res.json({ success: true, shot });
    } catch (err: any) {
        res.status(500).json({ error: err.message });
    }
}

export async function reorderShots(req: any, res: any) {
    try {
        const sceneId = req.params.sceneId || req.body.sceneId;
        const { shotOrderIds, shotIds } = req.body;
        await shotService.reorderShots(sceneId, shotOrderIds || shotIds || []);
        res.json({ success: true });
    } catch (err: any) {
        res.status(500).json({ error: err.message });
    }
}

export async function moveShot(req: any, res: any) {
    try {
        const shotId = req.params.shotId || req.body.shotId;
        const { targetSceneId, targetIndex } = req.body;
        const moved = await shotService.moveShot(shotId, targetSceneId, targetIndex || 0);
        res.json({ success: true, shot: moved });
    } catch (err: any) {
        res.status(500).json({ error: err.message });
    }
}

export async function duplicateShot(req: any, res: any) {
    try {
        const shotId = req.params.shotId || req.params.id;
        const shot = await shotService.duplicateShot(shotId);
        res.status(201).json(shot);
    } catch (err: any) {
        res.status(500).json({ error: err.message });
    }
}

export async function composePrompt(req: any, res: any) {
    try {
        const shotId = req.params.shotId || req.params.id;
        const result = await shotService.composePrompt(shotId);
        res.json(result);
    } catch (err: any) {
        res.status(500).json({ error: err.message });
    }
}

export async function getShotGenerations(req: any, res: any) {
    try {
        const shotId = req.params.shotId || req.params.id;
        const generations = await generationRepository.getGenerationsByShotId(shotId);
        res.json(generations);
    } catch (err: any) {
        res.status(500).json({ error: err.message });
    }
}

export async function setShotActiveMedia(req: any, res: any) {
    try {
        const shotId = req.params.shotId || req.params.id;
        const { mediaUrl, mediaType, assetId } = req.body;
        const updates: Record<string, any> = {};
        if (mediaType === 'video') updates.videoAssetId = assetId;
        else updates.imageAssetId = assetId;
        const updated = await shotService.updateShot(shotId, updates);
        res.json({ success: true, shot: updated });
    } catch (err: any) {
        res.status(500).json({ error: err.message });
    }
}

// ─── AI Breakdown Handlers ───
export async function generateAiBreakdown(req: any, res: any) {
    try {
        const scriptText = req.body.scriptText || req.body.premise || req.body.prompt;
        const storyboardId = req.params.id || req.body.storyboardId;
        if (storyboardId) {
            const scenes = await breakdownService.applyBreakdownToStoryboard(storyboardId, scriptText, req.user);
            return res.json({ success: true, scenes });
        }
        const breakdown = await breakdownService.breakdownScript({ scriptText, user: req.user });
        res.json(breakdown);
    } catch (err: any) {
        res.status(500).json({ error: err.message });
    }
}

export async function generateStory(req: any, res: any) {
    try {
        const story = await breakdownService.generateStory({ ...req.body, user: req.user });
        res.json(story);
    } catch (err: any) {
        res.status(500).json({ error: err.message });
    }
}

// ─── Generation Handlers (Asynchronous Jobs) ───
export async function generateShotMedia(req: any, res: any) {
    try {
        const shotId = req.params.shotId || req.params.id;
        const type = req.body.type || 'image';
        const job = await generationService.requestShotGeneration({
            shotId,
            type,
            options: req.body,
            user: req.user
        });
        res.status(202).json(job);
    } catch (err: any) {
        res.status(err.status || 500).json({ error: err.message });
    }
}

export async function generateShotImage(req: any, res: any) {
    req.body.type = 'image';
    return generateShotMedia(req, res);
}

export async function generateShotVideo(req: any, res: any) {
    req.body.type = 'video';
    return generateShotMedia(req, res);
}

export async function generateShotVoice(req: any, res: any) {
    req.body.type = 'voice';
    return generateShotMedia(req, res);
}

export async function generateShotSfx(req: any, res: any) {
    req.body.type = 'sfx';
    return generateShotMedia(req, res);
}

export async function generateSceneMusic(req: any, res: any) {
    try {
        const sceneId = req.params.id;
        const job = await generationService.requestShotGeneration({
            shotId: null,
            type: 'music',
            options: { ...req.body, sceneId },
            user: req.user
        });
        res.status(202).json(job);
    } catch (err: any) {
        res.status(err.status || 500).json({ error: err.message });
    }
}

export async function batchGenerateShots(req: any, res: any) {
    try {
        const storyboardId = req.params.id;
        const { sceneId, type = 'image' } = req.body;
        const result = await generationService.requestBatchGeneration({
            storyboardId,
            sceneId,
            type,
            options: req.body,
            user: req.user
        });
        res.status(202).json(result);
    } catch (err: any) {
        res.status(500).json({ error: err.message });
    }
}

export async function getGenerationJob(req: any, res: any) {
    try {
        const jobId = req.params.jobId || req.params.id;
        const job = await generationService.getJob(jobId);
        res.json(job);
    } catch (err: any) {
        res.status(404).json({ error: err.message });
    }
}

export async function cancelGenerationJob(req: any, res: any) {
    try {
        const jobId = req.params.jobId || req.params.id;
        const result = await generationService.cancelJob(jobId);
        res.json(result);
    } catch (err: any) {
        res.status(500).json({ error: err.message });
    }
}

// ─── Continuity Handlers ───
export async function auditContinuity(req: any, res: any) {
    try {
        const storyboardId = req.params.id;
        const audit = await continuityService.checkContinuity(storyboardId);
        res.json(audit);
    } catch (err: any) {
        res.status(500).json({ error: err.message });
    }
}

export async function getContinuityIssues(req: any, res: any) {
    try {
        const storyboardId = req.params.id;
        const issues = await continuityService.getIssues(storyboardId);
        res.json(issues);
    } catch (err: any) {
        res.status(500).json({ error: err.message });
    }
}

export async function autoFixContinuity(req: any, res: any) {
    try {
        const storyboardId = req.params.id;
        const result = await continuityService.autoFixAll(storyboardId);
        res.json(result);
    } catch (err: any) {
        res.status(500).json({ error: err.message });
    }
}

export async function fixContinuityIssue(req: any, res: any) {
    try {
        const issueId = req.params.issueId;
        const result = await continuityService.autoFixIssue(issueId);
        res.json(result);
    } catch (err: any) {
        res.status(500).json({ error: err.message });
    }
}

// ─── Bible Handlers ───
export async function listCharacters(req: any, res: any) {
    try {
        const list = await bibleService.listCharacters(req.params.id);
        res.json(list);
    } catch (err: any) {
        res.status(500).json({ error: err.message });
    }
}

export async function createCharacter(req: any, res: any) {
    try {
        const char = await bibleService.createCharacter(req.params.id, req.body, req.user);
        res.status(201).json(char);
    } catch (err: any) {
        res.status(500).json({ error: err.message });
    }
}

export async function updateCharacter(req: any, res: any) {
    try {
        const char = await bibleService.updateCharacter(req.params.characterId, req.body);
        res.json(char);
    } catch (err: any) {
        res.status(500).json({ error: err.message });
    }
}

export async function deleteCharacter(req: any, res: any) {
    try {
        await bibleService.deleteCharacter(req.params.characterId);
        res.json({ success: true });
    } catch (err: any) {
        res.status(500).json({ error: err.message });
    }
}

export async function createCharacterOutfit(req: any, res: any) {
    try {
        const outfit = await bibleService.createCharacterOutfit(req.params.characterId, req.body);
        res.status(201).json(outfit);
    } catch (err: any) {
        res.status(500).json({ error: err.message });
    }
}

export async function deleteCharacterOutfit(req: any, res: any) {
    try {
        await bibleService.deleteCharacterOutfit(req.params.outfitId);
        res.json({ success: true });
    } catch (err: any) {
        res.status(500).json({ error: err.message });
    }
}

export async function listLocations(req: any, res: any) {
    try {
        const list = await bibleService.listLocations(req.params.id);
        res.json(list);
    } catch (err: any) {
        res.status(500).json({ error: err.message });
    }
}

export async function createLocation(req: any, res: any) {
    try {
        const loc = await bibleService.createLocation(req.params.id, req.body, req.user);
        res.status(201).json(loc);
    } catch (err: any) {
        res.status(500).json({ error: err.message });
    }
}

export async function updateLocation(req: any, res: any) {
    try {
        const loc = await bibleService.updateLocation(req.params.locationId, req.body);
        res.json(loc);
    } catch (err: any) {
        res.status(500).json({ error: err.message });
    }
}

export async function deleteLocation(req: any, res: any) {
    try {
        await bibleService.deleteLocation(req.params.locationId);
        res.json({ success: true });
    } catch (err: any) {
        res.status(500).json({ error: err.message });
    }
}

export async function createLocationVariant(req: any, res: any) {
    try {
        const v = await bibleService.createLocationVariant(req.params.locationId, req.body);
        res.status(201).json(v);
    } catch (err: any) {
        res.status(500).json({ error: err.message });
    }
}

export async function deleteLocationVariant(req: any, res: any) {
    try {
        await bibleService.deleteLocationVariant(req.params.variantId);
        res.json({ success: true });
    } catch (err: any) {
        res.status(500).json({ error: err.message });
    }
}

export async function listProps(req: any, res: any) {
    try {
        const list = await bibleService.listProps(req.params.id);
        res.json(list);
    } catch (err: any) {
        res.status(500).json({ error: err.message });
    }
}

export async function createProp(req: any, res: any) {
    try {
        const p = await bibleService.createProp(req.params.id, req.body, req.user);
        res.status(201).json(p);
    } catch (err: any) {
        res.status(500).json({ error: err.message });
    }
}

export async function updateProp(req: any, res: any) {
    try {
        const p = await bibleService.updateProp(req.params.propId, req.body);
        res.json(p);
    } catch (err: any) {
        res.status(500).json({ error: err.message });
    }
}

export async function deleteProp(req: any, res: any) {
    try {
        await bibleService.deleteProp(req.params.propId);
        res.json({ success: true });
    } catch (err: any) {
        res.status(500).json({ error: err.message });
    }
}

// ─── Character Variants ───
export async function listCharacterVariants(req: any, res: any) {
    try {
        const variants = await bibleService.listCharacterVariants(req.params.characterId);
        res.json(variants);
    } catch (err: any) {
        res.status(500).json({ error: err.message });
    }
}

export async function createCharacterVariant(req: any, res: any) {
    try {
        const variant = await bibleService.createCharacterVariant(req.params.characterId, req.body);
        res.status(201).json(variant);
    } catch (err: any) {
        res.status(500).json({ error: err.message });
    }
}

export async function deleteCharacterVariant(req: any, res: any) {
    try {
        await bibleService.deleteCharacterVariant(req.params.variantId);
        res.json({ success: true });
    } catch (err: any) {
        res.status(500).json({ error: err.message });
    }
}

// ─── Vehicles ───
export async function listVehicles(req: any, res: any) {
    try {
        const vehicles = await bibleService.listVehicles(req.params.id);
        res.json(vehicles);
    } catch (err: any) {
        res.status(500).json({ error: err.message });
    }
}

export async function createVehicle(req: any, res: any) {
    try {
        const vehicle = await bibleService.createVehicle(req.params.id, req.body, req.user);
        res.status(201).json(vehicle);
    } catch (err: any) {
        res.status(500).json({ error: err.message });
    }
}

export async function deleteVehicle(req: any, res: any) {
    try {
        await bibleService.deleteVehicle(req.params.vehicleId);
        res.json({ success: true });
    } catch (err: any) {
        res.status(500).json({ error: err.message });
    }
}

// ─── Creatures & Key Assets ───
export async function listCreaturesAssets(req: any, res: any) {
    try {
        const items = await bibleService.listCreaturesAssets(req.params.id);
        res.json(items);
    } catch (err: any) {
        res.status(500).json({ error: err.message });
    }
}

export async function createCreatureAsset(req: any, res: any) {
    try {
        const item = await bibleService.createCreatureAsset(req.params.id, req.body, req.user);
        res.status(201).json(item);
    } catch (err: any) {
        res.status(500).json({ error: err.message });
    }
}

export async function deleteCreatureAsset(req: any, res: any) {
    try {
        await bibleService.deleteCreatureAsset(req.params.assetId);
        res.json({ success: true });
    } catch (err: any) {
        res.status(500).json({ error: err.message });
    }
}

// ─── Export & Handoff Handlers ───
export async function getAnimaticTimeline(req: any, res: any) {
    try {
        const timeline = await exportService.getAnimaticTimeline(req.params.id);
        res.json(timeline);
    } catch (err: any) {
        res.status(500).json({ error: err.message });
    }
}

export async function exportStoryboardPdf(req: any, res: any) {
    try {
        const pdfBuffer = await exportService.exportPdf(req.params.id);
        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader('Content-Disposition', `attachment; filename=storyboard-${req.params.id}.pdf`);
        res.send(pdfBuffer);
    } catch (err: any) {
        res.status(500).json({ error: err.message });
    }
}

export async function exportStoryboardJson(req: any, res: any) {
    try {
        const data = await exportService.exportJson(req.params.id);
        res.setHeader('Content-Type', 'application/json');
        res.setHeader('Content-Disposition', `attachment; filename=storyboard-${req.params.id}.json`);
        res.json(data);
    } catch (err: any) {
        res.status(500).json({ error: err.message });
    }
}

export async function importStoryboardJson(req: any, res: any) {
    try {
        const imported = await storyboardRepository.importStoryboardJson(req.user?.id, req.body || {});
        res.status(201).json({ success: true, storyboard: imported });
    } catch (err: any) {
        res.status(500).json({ success: false, error: err.message });
    }
}

export async function exportToTimeline(req: any, res: any) {
    try {
        const result = await exportService.exportToTimeline(req.params.id);
        res.json(result);
    } catch (err: any) {
        res.status(500).json({ error: err.message });
    }
}

export async function convertToFlow(req: any, res: any) {
    try {
        const result = await exportService.convertToFlow(req.params.id);
        res.json(result);
    } catch (err: any) {
        res.status(500).json({ error: err.message });
    }
}

// ─── Versions & History ───
export async function createVersion(req: any, res: any) {
    try {
        const v = await storyboardService.createVersion(req.params.id, req.body.name || req.body.note);
        res.status(201).json(v);
    } catch (err: any) {
        res.status(500).json({ error: err.message });
    }
}

export async function listVersions(req: any, res: any) {
    try {
        const list = await storyboardService.listVersions(req.params.id);
        res.json(list);
    } catch (err: any) {
        res.status(500).json({ error: err.message });
    }
}

// ─── Legacy & Phase Compatibility Handlers ───

export async function getStory(req: any, res: any) {
    try {
        const story = await (storyboardStoryScriptService as any).getStory(req.params.id, req.user?.id);
        res.json({ success: true, story });
    } catch (err: any) {
        res.status(500).json({ success: false, error: err.message });
    }
}

export async function saveStory(req: any, res: any) {
    try {
        const story = await (storyboardStoryScriptService as any).saveStory(req.params.id, req.body, req.user?.id);
        res.json({ success: true, story });
    } catch (err: any) {
        res.status(500).json({ success: false, error: err.message });
    }
}

export async function expandStory(req: any, res: any) {
    try {
        const story = await (storyboardStoryScriptService as any).expandStory(req.params.id, req.body, req.user);
        res.json({ success: true, story });
    } catch (err: any) {
        res.status(500).json({ success: false, error: err.message });
    }
}

export async function rewriteStory(req: any, res: any) {
    try {
        const story = await (storyboardStoryScriptService as any).rewriteStory(req.params.id, req.body, req.user);
        res.json({ success: true, story });
    } catch (err: any) {
        res.status(500).json({ success: false, error: err.message });
    }
}

export async function generateOutline(req: any, res: any) {
    try {
        const outline = await (storyboardStoryScriptService as any).generateOutline(req.params.id, req.body, req.user);
        res.json({ success: true, outline });
    } catch (err: any) {
        res.status(500).json({ success: false, error: err.message });
    }
}

export async function getScript(req: any, res: any) {
    try {
        const script = await (storyboardStoryScriptService as any).getScript(req.params.id, req.user?.id);
        res.json({ success: true, script });
    } catch (err: any) {
        res.status(500).json({ success: false, error: err.message });
    }
}

export async function saveScript(req: any, res: any) {
    try {
        const script = await (storyboardStoryScriptService as any).saveScript(req.params.id, req.body, req.user?.id);
        res.json({ success: true, script });
    } catch (err: any) {
        res.status(500).json({ success: false, error: err.message });
    }
}

export async function addScriptBlock(req: any, res: any) {
    try {
        const block = await (storyboardStoryScriptService as any).addScriptBlock(req.params.id, req.body, req.user?.id);
        res.status(201).json({ success: true, block });
    } catch (err: any) {
        res.status(500).json({ success: false, error: err.message });
    }
}

export async function updateScriptBlock(req: any, res: any) {
    try {
        const block = await (storyboardStoryScriptService as any).updateScriptBlock(req.params.blockId, req.body, req.user?.id);
        res.json({ success: true, block });
    } catch (err: any) {
        res.status(500).json({ success: false, error: err.message });
    }
}

export async function deleteScriptBlock(req: any, res: any) {
    try {
        await (storyboardStoryScriptService as any).deleteScriptBlock(req.params.blockId, req.user?.id);
        res.json({ success: true });
    } catch (err: any) {
        res.status(500).json({ success: false, error: err.message });
    }
}

export async function reorderScriptBlocks(req: any, res: any) {
    try {
        const blocks = await (storyboardStoryScriptService as any).reorderScriptBlocks(req.params.id, req.body.blockOrder, req.user?.id);
        res.json({ success: true, blocks });
    } catch (err: any) {
        res.status(500).json({ success: false, error: err.message });
    }
}

export async function generateScript(req: any, res: any) {
    try {
        const script = await (storyboardStoryScriptService as any).generateScript(req.params.id, req.body, req.user);
        res.json({ success: true, script });
    } catch (err: any) {
        res.status(500).json({ success: false, error: err.message });
    }
}

export async function rewriteScript(req: any, res: any) {
    try {
        const script = await (storyboardStoryScriptService as any).rewriteScript(req.params.id, req.body, req.user);
        res.json({ success: true, script });
    } catch (err: any) {
        res.status(500).json({ success: false, error: err.message });
    }
}

export async function parseScriptToScenes(req: any, res: any) {
    try {
        const scenes = await (storyboardStoryScriptService as any).parseScriptToScenes(req.params.id, req.user);
        res.json({ success: true, scenes });
    } catch (err: any) {
        res.status(500).json({ success: false, error: err.message });
    }
}

export async function unifiedGenerateText(req: any, res: any) {
    try {
        const text = await breakdownService.generateStory(req.body);
        res.json({ success: true, text });
    } catch (err: any) {
        res.status(500).json({ success: false, error: err.message });
    }
}

export async function unifiedGenerateImage(req: any, res: any) {
    try {
        const shotId = req.body.shotId || req.params.shotId;
        const job = await (generationService as any).createGenerationJob(shotId, { outputType: 'image', ...req.body }, req.user);
        res.json({ success: true, job });
    } catch (err: any) {
        res.status(500).json({ success: false, error: err.message });
    }
}

export async function unifiedGenerateVideo(req: any, res: any) {
    try {
        const shotId = req.body.shotId || req.params.shotId;
        const job = await (generationService as any).createGenerationJob(shotId, { outputType: 'video', ...req.body }, req.user);
        res.json({ success: true, job });
    } catch (err: any) {
        res.status(500).json({ success: false, error: err.message });
    }
}

export async function unifiedGenerateAudio(req: any, res: any) {
    try {
        const shotId = req.body.shotId || req.params.shotId;
        const job = await (generationService as any).createGenerationJob(shotId, { outputType: 'voice', ...req.body }, req.user);
        res.json({ success: true, job });
    } catch (err: any) {
        res.status(500).json({ success: false, error: err.message });
    }
}

// ─── Film Production Pipeline Handlers ───

export async function planSceneShots(req: any, res: any) {
    try {
        const { id: storyboardId, sceneId } = req.params;
        const { shotCount, style, directorStyle } = req.body;
        const proposedShots = await shotPlanningService.planSceneShots({
            storyboardId,
            sceneId,
            user: req.user,
            shotCount: shotCount || 5,
            style,
            directorStyle
        });
        res.json({ success: true, shots: proposedShots });
    } catch (err: any) {
        res.status(500).json({ success: false, error: err.message });
    }
}

export async function applySceneShotPlan(req: any, res: any) {
    try {
        const { sceneId } = req.params;
        const { shots, replaceExisting } = req.body;
        const createdShots = await shotPlanningService.applyShotPlan({
            sceneId,
            shots,
            replaceExisting: replaceExisting ?? false
        });
        res.status(201).json({ success: true, shots: createdShots });
    } catch (err: any) {
        res.status(500).json({ success: false, error: err.message });
    }
}

export async function analyzeScreenplay(req: any, res: any) {
    try {
        const { scriptText } = req.body;
        if (!scriptText || !scriptText.trim()) {
            return res.status(400).json({ success: false, error: 'Screenplay text is required.' });
        }
        const analysis = await scriptAnalysisService.analyzeScreenplay({
            scriptText,
            user: req.user
        });
        res.json({ success: true, analysis });
    } catch (err: any) {
        res.status(500).json({ success: false, error: err.message });
    }
}

export async function applyScreenplayAnalysis(req: any, res: any) {
    try {
        const { id: storyboardId } = req.params;
        const { analysis, generateShots } = req.body;
        const result = await scriptAnalysisService.applyScriptAnalysis({
            storyboardId,
            analysis,
            user: req.user,
            generateShots: generateShots ?? true
        });
        res.json(result);
    } catch (err: any) {
        res.status(500).json({ success: false, error: err.message });
    }
}

export async function getProjectCoverage(req: any, res: any) {
    try {
        const { id: storyboardId } = req.params;
        const audit = await coverageService.auditProjectCoverage(storyboardId);
        res.json({ success: true, ...audit });
    } catch (err: any) {
        res.status(500).json({ success: false, error: err.message });
    }
}

export async function updateProductionStatus(req: any, res: any) {
    try {
        const { id: storyboardId } = req.params;
        const { status } = req.body;
        const validStatuses = [
            'DRAFT', 'SCRIPT_READY', 'SHOT_PLAN_READY', 'STORYBOARD_READY',
            'GENERATING', 'TAKES_READY', 'SELECTED', 'CONTINUITY_APPROVED',
            'ANIMATIC_READY', 'EDIT_READY', 'FINAL'
        ];
        if (!validStatuses.includes(status)) {
            return res.status(400).json({ success: false, error: `Invalid status: ${status}` });
        }
        const updated = await storyboardRepository.updateStoryboard(storyboardId, {
            production_status: status
        });
        res.json({ success: true, storyboard: updated });
    } catch (err: any) {
        res.status(500).json({ success: false, error: err.message });
    }
}

export async function addShotTake(req: any, res: any) {
    try {
        const { shotId } = req.params;
        const { type, url, metadata } = req.body;
        const shot = await shotRepository.getShotById(shotId);
        if (!shot) return res.status(404).json({ error: 'Shot not found' });

        const takes = shot.takes || [];
        const newTake = {
            id: `take_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
            type: type || 'image',
            url,
            metadata: metadata || {},
            created_at: new Date().toISOString()
        };
        takes.push(newTake);

        const updatedShot = await shotRepository.updateShot(shotId, {
            takes,
            selected_take_id: newTake.id,
            imageUrl: type === 'image' ? url : shot.image_url,
            videoUrl: type === 'video' ? url : shot.video_url
        });
        res.json({ success: true, take: newTake, shot: updatedShot });
    } catch (err: any) {
        res.status(500).json({ success: false, error: err.message });
    }
}

export async function selectShotTake(req: any, res: any) {
    try {
        const { shotId, takeId } = req.params;
        const shot = await shotRepository.getShotById(shotId);
        if (!shot) return res.status(404).json({ error: 'Shot not found' });

        const takes = shot.takes || [];
        const selectedTake = takes.find((t: any) => t.id === takeId);
        if (!selectedTake) return res.status(404).json({ error: 'Take not found' });

        const updates: Record<string, any> = {
            selected_take_id: takeId
        };
        if (selectedTake.type === 'video') {
            updates.videoUrl = selectedTake.url;
        } else {
            updates.imageUrl = selectedTake.url;
        }

        const updatedShot = await shotRepository.updateShot(shotId, updates);
        res.json({ success: true, selectedTake, shot: updatedShot });
    } catch (err: any) {
        res.status(500).json({ success: false, error: err.message });
    }
}

// ─── Phase 16: Pro Auteur Director & Call Sheet Production ───
export async function applyDirectorStyle(req: any, res: any) {
    try {
        const { directorStyle, instruction, mode } = req.body;
        const result = await productionExportService.runDirectorAgent({
            projectId: req.params.id,
            instruction: instruction || `Apply ${directorStyle || 'Cinematic'} auteur director aesthetic and composition`,
            mode: mode || 'style_pass',
            user: req.user
        });
        res.json(result);
    } catch (err: any) {
        res.status(500).json({ error: err.message });
    }
}

export async function getCallSheet(req: any, res: any) {
    try {
        const breakdown = await productionExportService.getProductionBreakdown(req.params.id, req.user?.id);
        res.json(breakdown);
    } catch (err: any) {
        res.status(500).json({ error: err.message });
    }
}

export async function exportShotListCsv(req: any, res: any) {
    try {
        const csv = await productionExportService.exportShotListCsv(req.params.id, req.user?.id);
        res.setHeader('Content-Type', 'text/csv');
        res.setHeader('Content-Disposition', `attachment; filename="shot_list_${req.params.id}.csv"`);
        res.send(csv);
    } catch (err: any) {
        res.status(500).json({ error: err.message });
    }
}

export async function exportScreenplayFountain(req: any, res: any) {
    try {
        const fountain = await productionExportService.exportScreenplayFountain(req.params.id, req.user?.id);
        res.setHeader('Content-Type', 'text/plain');
        res.setHeader('Content-Disposition', `attachment; filename="screenplay_${req.params.id}.fountain"`);
        res.send(fountain);
    } catch (err: any) {
        res.status(500).json({ error: err.message });
    }
}

// ─── Blockbuster Screenplay Import, Templates & Industry PDF ───
export async function importScreenplayFile(req: any, res: any) {
    try {
        const { format = 'fountain', content = '' } = req.body;
        if (!content.trim()) {
            return res.status(400).json({ error: 'No screenplay content provided' });
        }

        let blocks: any[] = [];
        if (format === 'fdx' || content.includes('<FinalDraft') || content.includes('<Paragraph')) {
            blocks = storyboardScreenplayParser.parseFDX(content);
        } else {
            blocks = storyboardScreenplayParser.parseFountain(content);
        }

        const fountainText = storyboardScreenplayParser.exportToFountain(blocks);
        res.json({
            success: true,
            format,
            blockCount: blocks.length,
            blocks,
            fountainText
        });
    } catch (err: any) {
        res.status(500).json({ error: err.message });
    }
}

export async function getScriptStructureTemplates(req: any, res: any) {
    try {
        const templates = storyboardScreenplayParser.getStructureTemplates();
        res.json({ success: true, templates });
    } catch (err: any) {
        res.status(500).json({ error: err.message });
    }
}

export async function exportScreenplayPdf(req: any, res: any) {
    try {
        const sbId = req.params.id;
        const sb = await storyboardRepository.getStoryboardById(sbId);
        if (!sb) return res.status(404).json({ error: 'Storyboard not found' });

        let blocks: any[] = [];
        if (sb.screenplay_raw) {
            blocks = storyboardScreenplayParser.parseFountain(sb.screenplay_raw);
        } else {
            // Build blocks from scenes & shots
            const scenes = await storyboardRepository.getScenesByStoryboardId(sbId);
            for (const sc of scenes) {
                blocks.push({
                    block_type: 'scene_heading',
                    content: sc.heading || `INT. SCENE ${sc.scene_number} - DAY`
                });
                if (sc.description) {
                    blocks.push({ block_type: 'action', content: sc.description });
                }
                const shots = await shotRepository.getShotsBySceneId(sc.id);
                for (const sh of shots) {
                    if (sh.dialogue) {
                        const parts = sh.dialogue.split(':');
                        if (parts.length > 1) {
                            blocks.push({ block_type: 'character', content: parts[0].trim().toUpperCase() });
                            blocks.push({ block_type: 'dialogue', content: parts.slice(1).join(':').trim() });
                        } else {
                            blocks.push({ block_type: 'dialogue', content: sh.dialogue.trim() });
                        }
                    } else if (sh.action) {
                        blocks.push({ block_type: 'action', content: sh.action });
                    }
                }
            }
        }

        if (blocks.length === 0) {
            blocks = [
                { block_type: 'scene_heading', content: 'INT. PRODUCTION STAGE - DAY' },
                { block_type: 'action', content: sb.prompt || 'Opening scene of the film.' }
            ];
        }

        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader('Content-Disposition', `attachment; filename="${(sb.title || 'screenplay').replace(/[^a-zA-Z0-9_-]/g, '_')}.pdf"`);

        await storyboardScreenplayPdfService.generatePdf({
            title: sb.title || 'UNTITLED SCREENPLAY',
            author: req.user?.name || req.user?.email || 'Sceneity AI Director',
            blocks,
            writableStream: res
        });
    } catch (err: any) {
        console.error('Screenplay PDF generation error:', err);
        if (!res.headersSent) {
            res.status(500).json({ error: err.message });
        }
    }
}

export async function getUniverseTimeline(req: any, res: any) {
    try {
        const { universeId } = req.params;
        const films = await storyboardRepository.listStoryboardsByUniverse(universeId, req.user?.id);
        res.json({
            success: true,
            universeId,
            filmsCount: films.length,
            films
        });
    } catch (err: any) {
        res.status(500).json({ error: err.message });
    }
}

// ─── Takes & Multi-Panel Frames ───
export async function listTakes(req: any, res: any) {
    try {
        const takes = await shotRepository.listTakes(req.params.shotId);
        res.json({ success: true, data: takes });
    } catch (err: any) {
        res.status(500).json({ error: err.message });
    }
}

export async function createTake(req: any, res: any) {
    try {
        const take = await shotRepository.createTake({
            shotId: req.params.shotId,
            ...req.body
        });
        res.status(201).json({ success: true, data: take });
    } catch (err: any) {
        res.status(500).json({ error: err.message });
    }
}

export async function updateTake(req: any, res: any) {
    try {
        const take = await shotRepository.updateTake(req.params.takeId, req.body);
        res.json({ success: true, data: take });
    } catch (err: any) {
        res.status(500).json({ error: err.message });
    }
}

export async function deleteTake(req: any, res: any) {
    try {
        await shotRepository.deleteTake(req.params.takeId);
        res.json({ success: true, message: 'Take deleted' });
    } catch (err: any) {
        res.status(500).json({ error: err.message });
    }
}

// ─── Visual Match Drift Checker & State Timeline ───
export async function checkVisualMatch(req: any, res: any) {
    try {
        const result = await visualMatchService.checkVisualMatch({
            ...req.body,
            user: req.user
        });
        res.json({ success: true, data: result });
    } catch (err: any) {
        res.status(500).json({ success: false, error: err.message });
    }
}

export async function getFilmStateTimeline(req: any, res: any) {
    try {
        const timeline = await continuityService.getFilmStateTimeline(req.params.id);
        res.json({ success: true, data: timeline });
    } catch (err: any) {
        res.status(500).json({ success: false, error: err.message });
    }
}

// ─── Phase 5: Animatic, 3D/VFX Handoff & Timeline Handlers ───

export async function getVfxBreakdown(req: any, res: any) {
    try {
        const breakdown = await vfxHandoffService.getVfxBreakdown(req.params.id);
        res.json({ success: true, data: breakdown });
    } catch (err: any) {
        res.status(500).json({ success: false, error: err.message });
    }
}

export async function exportPrevisPackage(req: any, res: any) {
    try {
        const format = req.query.format || 'json';
        const previs = await vfxHandoffService.exportPrevisData(req.params.id, format);
        if (format === 'usd') {
            res.setHeader('Content-Type', 'text/plain');
            res.setHeader('Content-Disposition', `attachment; filename="previs_cameras_${req.params.id}.usda"`);
            return res.send(previs);
        }
        res.json({ success: true, data: previs });
    } catch (err: any) {
        res.status(500).json({ success: false, error: err.message });
    }
}

export async function getSoundMusicPlan(req: any, res: any) {
    try {
        const plan = await soundMusicService.getSoundMusicPlan(req.params.id);
        res.json({ success: true, data: plan });
    } catch (err: any) {
        res.status(500).json({ success: false, error: err.message });
    }
}

export async function exportTimelineEdl(req: any, res: any) {
    try {
        const edl = await timelineExportService.exportCmx3600Edl(req.params.id);
        res.setHeader('Content-Type', 'text/plain');
        res.setHeader('Content-Disposition', `attachment; filename="timeline_${req.params.id}.edl"`);
        res.send(edl);
    } catch (err: any) {
        res.status(500).json({ success: false, error: err.message });
    }
}

export async function exportTimelineOtio(req: any, res: any) {
    try {
        const otio = await timelineExportService.exportOtio(req.params.id);
        res.setHeader('Content-Type', 'application/json');
        res.setHeader('Content-Disposition', `attachment; filename="timeline_${req.params.id}.otio"`);
        res.json(otio);
    } catch (err: any) {
        res.status(500).json({ success: false, error: err.message });
    }
}

export async function exportMultiPanelPdf(req: any, res: any) {
    try {
        const panels = parseInt(req.query.panels || req.body?.panels || 4, 10);
        const pdfBuffer = await timelineExportService.exportMultiPanelPdf(req.params.id, { panelsPerPage: panels });
        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader('Content-Disposition', `attachment; filename="storyboard_panels_${req.params.id}.pdf"`);
        res.send(pdfBuffer);
    } catch (err: any) {
        res.status(500).json({ success: false, error: err.message });
    }
}

// ─── Phase 6: Collaboration, Approvals, Review Links & Safety Handlers ───

export async function addShotComment(req: any, res: any) {
    try {
        const comment = await collaborationService.addComment({
            storyboardId: req.params.id,
            shotId: req.body.shotId,
            userId: req.user?.id,
            userName: req.user?.name || req.body.userName,
            userAvatar: req.user?.avatar || req.body.userAvatar,
            content: req.body.content,
            xPct: req.body.xPct,
            yPct: req.body.yPct,
            mentions: req.body.mentions
        });
        res.status(201).json({ success: true, data: comment });
    } catch (err: any) {
        res.status(500).json({ success: false, error: err.message });
    }
}

export async function listShotComments(req: any, res: any) {
    try {
        const comments = await collaborationService.listComments(req.params.id, req.query.shotId);
        res.json({ success: true, data: comments });
    } catch (err: any) {
        res.status(500).json({ success: false, error: err.message });
    }
}

export async function resolveShotComment(req: any, res: any) {
    try {
        const comment = await collaborationService.resolveComment(req.params.commentId, req.user?.id);
        res.json({ success: true, data: comment });
    } catch (err: any) {
        res.status(500).json({ success: false, error: err.message });
    }
}

export async function deleteShotComment(req: any, res: any) {
    try {
        await collaborationService.deleteComment(req.params.commentId);
        res.json({ success: true, message: 'Comment deleted' });
    } catch (err: any) {
        res.status(500).json({ success: false, error: err.message });
    }
}

export async function updateShotApproval(req: any, res: any) {
    try {
        const shot = await collaborationService.updateShotApproval(req.params.shotId, {
            ...req.body,
            userId: req.user?.id,
            userName: req.user?.name
        });
        res.json({ success: true, data: shot });
    } catch (err: any) {
        res.status(500).json({ success: false, error: err.message });
    }
}

export async function createReviewLink(req: any, res: any) {
    try {
        const link = await collaborationService.createReviewLink(req.params.id, {
            ...req.body,
            createdBy: req.user?.id
        });
        res.status(201).json({ success: true, data: link });
    } catch (err: any) {
        res.status(500).json({ success: false, error: err.message });
    }
}

export async function getReviewLink(req: any, res: any) {
    try {
        const reviewData = await collaborationService.getReviewLinkData(req.params.token);
        res.json({ success: true, data: reviewData });
    } catch (err: any) {
        res.status(404).json({ success: false, error: err.message });
    }
}

export async function compareVersions(req: any, res: any) {
    try {
        const diff = await collaborationService.compareVersions(req.params.v1Id, req.params.v2Id);
        res.json({ success: true, data: diff });
    } catch (err: any) {
        res.status(500).json({ success: false, error: err.message });
    }
}

export async function restoreVersion(req: any, res: any) {
    try {
        const restored = await collaborationService.restoreVersion(req.params.versionId, req.user?.id);
        res.json({ success: true, data: restored, message: 'Version successfully restored' });
    } catch (err: any) {
        res.status(500).json({ success: false, error: err.message });
    }
}

export async function getActivityFeed(req: any, res: any) {
    try {
        const feed = await collaborationService.getActivityFeed(req.params.id, parseInt(req.query.limit || 30, 10));
        res.json({ success: true, data: feed });
    } catch (err: any) {
        res.status(500).json({ success: false, error: err.message });
    }
}

export async function checkSafetyGuardrail(req: any, res: any) {
    try {
        const result = copyrightGuardrailService.checkPromptSafety(req.body.text || req.body.prompt);
        res.json({ success: true, data: result });
    } catch (err: any) {
        res.status(500).json({ success: false, error: err.message });
    }
}







