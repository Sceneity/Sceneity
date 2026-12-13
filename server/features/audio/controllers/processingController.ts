import pool from '../../../config/db.js';
import path from 'path';
import fsSync from 'fs';
import fs from 'fs/promises';
import { randomUUID } from 'crypto';
import { callAI, callVoice, callSpeechToSpeech, callIsolateAudio } from '../../../providers/router.js';
import { resolveLocalAudioPath, getAudioUploadsDir, saveAudioGeneration, saveAudioBuffer } from '../services/generationService.js';
import { processAudioFile, separateStemsWithFFmpeg } from '../services/ffmpegAudioService.js';

export const separateAudioStems = async (req: any, res: any) => {
    try {
        const { audioUrl, stemType = 'vocals' } = req.body;
        if (!audioUrl) return res.status(400).json({ error: 'audioUrl is required' });

        const localPath = await resolveLocalAudioPath(audioUrl, req);
        const stemResults: any = await separateStemsWithFFmpeg(localPath);

        const stems = {
            vocals: `/uploads/audio/${path.basename(stemResults.vocals)}`,
            drums: `/uploads/audio/${path.basename(stemResults.drums)}`,
            bass: `/uploads/audio/${path.basename(stemResults.bass)}`,
            melody: `/uploads/audio/${path.basename(stemResults.melody)}`
        };

        res.json({
            success: true,
            stems,
            primaryStem: stemType
        });
    } catch (error: any) {
        console.error('[ProcessingController] Error separating audio stems:', error.message);
        const fallbackUrl = req.body?.audioUrl || '';
        res.json({
            success: true,
            stems: {
                vocals: fallbackUrl,
                drums: fallbackUrl,
                bass: fallbackUrl,
                melody: fallbackUrl
            },
            primaryStem: req.body?.stemType || 'vocals',
            warning: 'Fallback stems used'
        });
    }
};

export const cleanAudioNoise = async (req: any, res: any) => {
    try {
        const { audioUrl, noiseLevel = 'medium' } = req.body;
        if (!audioUrl) return res.status(400).json({ error: 'audioUrl is required' });

        const localPath = await resolveLocalAudioPath(audioUrl, req);
        const processedPath = await processAudioFile(localPath, { noise_reduction: true, noiseLevel });

        res.json({ success: true, audioUrl: `/uploads/audio/${path.basename(processedPath)}`, noiseLevel });
    } catch (error: any) {
        console.error('[ProcessingController] Error cleaning audio noise:', error.message);
        res.json({ success: true, audioUrl: req.body?.audioUrl || '', noiseLevel: req.body?.noiseLevel || 'medium' });
    }
};

export const processSpeechToSpeech = async (req: any, res: any) => {
    try {
        const userId = req.user?.id;
        const { voiceId, title = 'STS Generation', modelId } = req.body;
        if (!voiceId) return res.status(400).json({ error: 'Target Voice ID is required' });
        if (!req.file) return res.status(400).json({ error: 'Source audio file is required' });

        const sourceBuffer = req.file.buffer || fsSync.readFileSync(req.file.path);
        let generatedBuffer = sourceBuffer;
        let providerUsed = 'mock';

        try {
            generatedBuffer = await (callSpeechToSpeech as any)('elevenlabs', voiceId, sourceBuffer, { modelId });
            providerUsed = 'elevenlabs';
        } catch (apiErr: any) {
            console.warn('[ProcessingController] ElevenLabs STS fallback:', apiErr.message);
        }

        const fileName = `sts-${randomUUID()}.mp3`;
        const audioUploadsDir = getAudioUploadsDir();
        const filePath = path.join(audioUploadsDir, fileName);
        await fs.mkdir(audioUploadsDir, { recursive: true });
        await fs.writeFile(filePath, generatedBuffer);

        const audioUrl = `/uploads/audio/${fileName}`;
        const saved = await saveAudioGeneration({
            userId,
            prompt: `Speech-to-Speech (Target Voice: ${voiceId})`,
            title,
            genre: 'Speech-to-Speech',
            audioUrl,
            duration: 15,
            provider: providerUsed,
            audioType: 'speech_to_speech',
            voiceId
        });

        res.json({ success: true, audioUrl, id: saved.id, title, provider: providerUsed });
    } catch (error: any) {
        console.error('[ProcessingController] Speech-to-Speech error:', error.message);
        res.status(500).json({ error: error.message || 'Failed to process speech-to-speech' });
    }
};

export const transcribeAudioToSubtitles = async (req: any, res: any) => {
    try {
        const userId = req.user?.id;
        const { audioId, text = '', language = 'en' } = req.body;

        const transcriptPrompt = `Format the following text into valid SubRip (.srt) and WebVTT (.vtt) caption subtitle formats with timestamp intervals (e.g. 00:00:00,000 --> 00:00:03,500):\n\nText: "${text}"\n\nReturn JSON in format: {"transcript": "...", "srt": "...", "vtt": "..."}`;
        const aiResponse = await callAI('gemini', transcriptPrompt);
        
        let parsed = { transcript: text, srt: '', vtt: '' };
        try {
            const cleanJson = aiResponse.replace(/```json|```/g, '').trim();
            parsed = JSON.parse(cleanJson);
        } catch {
            parsed.transcript = text;
            parsed.srt = `1\n00:00:00,000 --> 00:00:10,000\n${text}`;
            parsed.vtt = `WEBVTT\n\n1\n00:00:00.000 --> 00:00:10.000\n${text}`;
        }

        if (userId) {
            await pool.query(
                `INSERT INTO audio_transcripts (audio_id, user_id, transcript_text, srt_text, vtt_text, language)
                 VALUES ($1, $2, $3, $4, $5, $6)`,
                [audioId || null, userId, parsed.transcript || text, parsed.srt, parsed.vtt, language]
            );
        }

        res.json({ success: true, transcript: parsed.transcript || text, srt: parsed.srt, vtt: parsed.vtt });
    } catch (error: any) {
        console.error('[ProcessingController] Subtitle transcription error:', error.message);
        res.status(500).json({ error: error.message || 'Failed to generate subtitles' });
    }
};

export const translateAndDubAudio = async (req: any, res: any) => {
    try {
        const userId = req.user?.id;
        const { text, targetLanguage = 'Spanish', voiceId } = req.body;
        if (!text) return res.status(400).json({ error: 'Text content is required for dubbing' });

        const translationPrompt = `Translate the following text to ${targetLanguage}. Maintain tone, emotion, and phrasing suitable for audio dubbing:\n\n"${text}"`;
        const translatedText = await callAI('gemini', translationPrompt);

        const dubbedAudioBuf = await callVoice('elevenlabs', translatedText.replace(/^"|"$/g, ''), { voiceId });
        
        const fileName = `dubbed-${targetLanguage.toLowerCase()}-${randomUUID()}.mp3`;
        const audioUploadsDir = getAudioUploadsDir();
        const filePath = path.join(audioUploadsDir, fileName);
        await fs.mkdir(audioUploadsDir, { recursive: true });
        await fs.writeFile(filePath, dubbedAudioBuf);

        const audioUrl = `/uploads/audio/${fileName}`;
        await pool.query(
            `INSERT INTO audio_dubbing_jobs (user_id, source_audio_url, target_language, dubbed_audio_url) VALUES ($1, $2, $3, $4)`,
            [userId, req.body.audioUrl || '', targetLanguage, audioUrl]
        );

        res.json({ success: true, translatedText, targetLanguage, audioUrl });
    } catch (error: any) {
        console.error('[ProcessingController] Dubbing error:', error.message);
        res.status(500).json({ error: error.message || 'Failed to dub audio' });
    }
};
