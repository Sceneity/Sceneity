import express from 'express';
import fs from 'fs';
import multer from 'multer';
import path from 'path';
import { getEditorProject, saveEditorProject, getAllProjects, deleteEditorProject } from '../controllers/projectController.js';
import { uploadEditorMedia, deleteEditorMedia, importEditorMediaFromUrl } from '../controllers/uploadController.js';
import { exportEditorVideo, getExportProgress } from '../controllers/exportController.js';
import { getAssets, saveAsset, deleteAsset } from '../controllers/assetController.js';
import { generateVoiceover, getVoiceoverVoices } from '../controllers/voiceoverController.js';
import { generateSong } from '../controllers/songController.js';
import { generateText } from '../controllers/textController.js';
import { generateVfx, applyVideoVfx } from '../controllers/vfxController.js';
import { generateMotionTrack } from '../controllers/motionTrackingController.js';
import { generateBroll, generateBrollFromScript } from '../controllers/brollController.js';
import { generateAiDirectorTimeline } from '../controllers/aiDirectorController.js';
import { generateSoundEffect } from '../controllers/soundEffectController.js';
import { generateCaptions } from '../controllers/captionsController.js';
import { generateTalkingHead } from '../controllers/talkingHeadController.js';
import { generateScriptToVideo } from '../controllers/scriptToVideoController.js';
import { generateInpainting } from '../controllers/inpaintingController.js';
import { generateBgRemoval } from '../controllers/bgRemovalController.js';
import { generateInterpolation } from '../controllers/videoEnhanceController.js';
import { analyzeVideoScenes, generatePipelineAudio, exportPipelineMix } from '../controllers/videoToSfxController.js';
import { searchFreesound, downloadFreesound } from '../controllers/freesoundController.js';
import { getClipFilters, saveClipFilters, suggestColorGrade } from '../controllers/filterController.js';
import { processAudio } from '../controllers/audioController.js';
import { mediaDir } from '../services/paths.js';
import { authMiddleware } from '../../../../middlewares/authMiddleware.js';
import { checkCredits } from '../../../../middlewares/pricingMiddleware.js';
import { CREDIT_COSTS } from '../../../../config/pricing.js';

const router = express.Router();

const allowedTypes = new Set([
  'video/mp4',
  'image/png',
  'image/jpeg',
  'audio/mpeg',
  'audio/mp3',
  'audio/wav',
  'audio/x-wav',
]);

const storage = multer.diskStorage({
  destination: (_req: any, _file: any, cb: any) => {
    fs.mkdirSync(mediaDir, { recursive: true });
    cb(null, mediaDir);
  },
  filename: (_req: any, file: any, cb: any) => {
    const ext = path.extname(file.originalname);
    cb(null, `${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 250 * 1024 * 1024 },
  fileFilter: (_req: any, file: any, cb: any) => {
    if (!allowedTypes.has(file.mimetype)) {
      cb(new Error('Unsupported media type.'));
      return;
    }
    cb(null, true);
  },
});

router.get('/health', (_req: any, res: any) => {
  res.json({ success: true, feature: 'video-editor' });
});
router.get('/voices', getVoiceoverVoices);

router.post('/upload', upload.single('media'), uploadEditorMedia);
router.delete('/upload', deleteEditorMedia);
router.post('/import-url', importEditorMediaFromUrl);
router.post('/export', exportEditorVideo);
router.get('/export-progress/:jobId', getExportProgress);
router.get('/projects', getAllProjects);
router.get('/projects/:projectId', getEditorProject);
router.put('/projects/:projectId', saveEditorProject);
router.delete('/projects/:projectId', deleteEditorProject);

// AI Generation routes (Protected by credits)
router.post('/generate/voiceover', authMiddleware, checkCredits(CREDIT_COSTS.video_editor_voiceover), generateVoiceover);
router.post('/generate/song', authMiddleware, checkCredits(CREDIT_COSTS.video_editor_song), generateSong);
router.post('/generate/text', authMiddleware, checkCredits(CREDIT_COSTS.video_editor_text), generateText);
router.post('/generate/captions', authMiddleware, checkCredits(CREDIT_COSTS.video_editor_captions), generateCaptions);
router.post('/generate/talking-head', authMiddleware, checkCredits(CREDIT_COSTS.video_editor_talking_head), generateTalkingHead);
router.post('/generate/script-to-video', authMiddleware, checkCredits(CREDIT_COSTS.video_editor_script_to_video), generateScriptToVideo);
router.post('/generate/inpainting', authMiddleware, checkCredits(CREDIT_COSTS.video_editor_inpainting), generateInpainting);
router.post('/generate/bg-removal', authMiddleware, checkCredits(CREDIT_COSTS.video_editor_bg_removal), generateBgRemoval);
router.post('/generate/interpolate', authMiddleware, checkCredits(CREDIT_COSTS.video_editor_interpolate), generateInterpolation);
router.post('/generate/vfx', authMiddleware, checkCredits(CREDIT_COSTS.video_editor_vfx), generateVfx);
router.post('/vfx/apply', authMiddleware, checkCredits(CREDIT_COSTS.video_editor_vfx_apply), upload.single('video'), applyVideoVfx);
router.post('/generate/motion-track', authMiddleware, checkCredits(CREDIT_COSTS.video_editor_motion_track), generateMotionTrack);
router.post('/generate/broll', authMiddleware, checkCredits(CREDIT_COSTS.video_editor_broll), generateBroll);
router.post('/generate/broll-from-script', authMiddleware, checkCredits(CREDIT_COSTS.video_editor_broll_script), generateBrollFromScript);
router.post('/generate/ai-director', authMiddleware, checkCredits(CREDIT_COSTS.video_editor_ai_director), generateAiDirectorTimeline);
router.post('/generate/sound-effect', authMiddleware, checkCredits(CREDIT_COSTS.video_editor_sound_effect), generateSoundEffect);
router.get('/freesound/search', searchFreesound);
router.post('/freesound/download', downloadFreesound);
router.get('/filters/:projectId/:clipId', getClipFilters);
router.post('/filters/suggest', authMiddleware, checkCredits(CREDIT_COSTS.video_editor_color_suggest), suggestColorGrade);
router.post('/filters', saveClipFilters);

// Audio Processing routes
router.post('/audio/process', authMiddleware, checkCredits(CREDIT_COSTS.video_editor_audio_process), processAudio);
router.post('/audio/effects', authMiddleware, checkCredits(CREDIT_COSTS.video_editor_audio_process), processAudio);

// Asset routes
router.get('/assets/:projectId', getAssets);
router.post('/assets', saveAsset);
router.delete('/assets/:id', deleteAsset);

// Video-to-SFX Pipeline routes
router.post('/pipeline/analyze-scenes', authMiddleware, checkCredits(CREDIT_COSTS.video_pipeline_analyze), analyzeVideoScenes);
router.post('/pipeline/generate-audio', authMiddleware, checkCredits(CREDIT_COSTS.video_pipeline_generate), generatePipelineAudio);
router.post('/pipeline/export-mix', authMiddleware, checkCredits(CREDIT_COSTS.video_pipeline_export), exportPipelineMix);

export default router;
