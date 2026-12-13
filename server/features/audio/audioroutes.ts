import express from 'express';
import { generateAudio, generateVoiceover, generateTextToSpeech, generateSoundEffect, extendAudioSong, generateMultiVoiceDialogue } from './controllers/generationController.js';
import { getVoices, cloneUserVoice, getCustomVoices, designVoice } from './controllers/voiceController.js';
import { separateAudioStems, cleanAudioNoise, processSpeechToSpeech, transcribeAudioToSubtitles, translateAndDubAudio } from './controllers/processingController.js';
import { enhanceAudio, getAudioEffects, saveAudioEffects, processAudioWithEffects, processSpatial8DAudio } from './controllers/effectsController.js';
import { searchFreesoundAudio, importFreesoundAudio } from './controllers/freesoundController.js';
import { getPronunciations, addPronunciation, removePronunciation } from './controllers/pronunciationController.js';
import { getAudioHistory, deleteAudio, downloadAudio } from './controllers/historyController.js';
import { exportTimelineProject, generateAudiogram, trimAudio } from './controllers/exportController.js';

import { authMiddleware, optionalAuth } from '../../middlewares/authMiddleware.js';
import multer from 'multer';

const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 50 * 1024 * 1024 }
});

import { generationLimiter } from '../../middlewares/rateLimiter.js';

const router = express.Router();

// Audio Generation (Music & Voice)
router.post('/generate', optionalAuth, generationLimiter, generateAudio);
router.post('/voiceover', optionalAuth, generationLimiter, generateVoiceover);
router.post('/text-to-speech', optionalAuth, generationLimiter, generateTextToSpeech);
router.post('/sound-effect', optionalAuth, generationLimiter, generateSoundEffect);
router.post('/song/extend', authMiddleware, generationLimiter, extendAudioSong);
router.post('/dialogue/generate', optionalAuth, generationLimiter, generateMultiVoiceDialogue);

// Voice Management
router.get('/voices', getVoices);
router.post('/voice-clone', authMiddleware, upload.single('sample'), cloneUserVoice);
router.get('/custom-voices', authMiddleware, getCustomVoices);
router.post('/voice-design', authMiddleware, designVoice);

// Audio Processing & FX
router.post('/stems/separate', authMiddleware, separateAudioStems);
router.post('/fx/clean-noise', authMiddleware, cleanAudioNoise);
router.post('/speech-to-speech', authMiddleware, upload.single('audio'), processSpeechToSpeech);
router.post('/transcribe', authMiddleware, transcribeAudioToSubtitles);
router.post('/dubbing/translate', authMiddleware, translateAndDubAudio);

// Enhancements & Effects
router.post('/enhance', authMiddleware, enhanceAudio);
router.get('/effects/:clipId', authMiddleware, getAudioEffects);
router.post('/effects', authMiddleware, saveAudioEffects);
router.post('/process', authMiddleware, processAudioWithEffects);
router.post('/spatial-8d', authMiddleware, processSpatial8DAudio);

// Freesound Integration
router.get('/freesound/search', optionalAuth, searchFreesoundAudio);
router.post('/freesound/import', authMiddleware, importFreesoundAudio);

// Pronunciation Dictionary
router.get('/pronunciations', authMiddleware, getPronunciations);
router.post('/pronunciations', authMiddleware, addPronunciation);
router.delete('/pronunciations/:id', authMiddleware, removePronunciation);

// Multitrack / Timeline Export & Video Audiogram
router.post('/projects/export', authMiddleware, exportTimelineProject);
router.post('/audiogram', authMiddleware, generateAudiogram);
router.post('/trim', authMiddleware, trimAudio);

// History & Downloads
router.get('/history', authMiddleware, getAudioHistory);
router.delete('/:id', authMiddleware, deleteAudio);
router.get('/:id/download', authMiddleware, downloadAudio);

export default router;
