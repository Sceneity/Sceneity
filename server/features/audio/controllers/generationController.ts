import { callMusic, callVoice, callSoundEffect } from '../../../providers/router.js';
import pool from '../../../config/db.js';
import { getAudioCreditCost } from '../../../config/pricing.js';
import { generateAudioSchema, voiceoverSchema, soundEffectSchema } from '../validations/audioValidations.js';
import { titleFromText, formatDuration } from '../utils/audioFormatting.js';
import { saveAudioGeneration, saveAudioBuffer, getAudioUploadsDir } from '../services/generationService.js';
import { reserveGenerationCredits, commitGenerationCredits, releaseGenerationCredits, getGenerationOperationId, isSuccessfulGeneration } from '../../../services/generationBillingService.js';
import { stitchAudioSegments } from '../services/ffmpegAudioService.js';
import { randomUUID } from 'crypto';
import path from 'path';
import fs from 'fs/promises';

const VOICE_PRESETS: Record<string, string> = { rachel: '21m00Tcm4TlvDq8ikWAM', adam: 'pNInz6obpgDQGcFmaJgB', bella: 'EXAVITQu4vr4xnSDxMaL', antoni: 'ErXwobaYiN019PkySvjV', elli: 'MF3mGyEYCl7XYWbV9V6O' };

export const generateAudio = async (req: any, res: any) => {
    const startTime = Date.now();
    let reservationTransactionId: any = null;
    try {
        const validated = generateAudioSchema.parse(req.body);
        const { mode = 'advanced', prompt = '', songType = 'Pop song', genre = 'any', mood = 'Any', tempo = 'Auto', language = 'Auto', vocalStyle = 'Auto', durationSeconds = 30, forceInstrumental = false, provider = 'elevenlabs', title = '', style = '', lyrics = '', modelId = 'music_v1', outputFormat = 'mp3_44100_128', songStructure = 'Auto', styleStrength = 0.6, weirdness = 0.3 } = validated;
        
        const userId = req.user?.id;
        const userTier = req.user?.plan || 'free';
        const generationMode = mode === 'simple' ? 'simple' : 'advanced';
        const cleanTitle = String(title || '').trim();
        const cleanLyrics = String(lyrics || '').trim();
        const cleanStyle = String(style || '').trim();
        const isInstrumental = Boolean(forceInstrumental) || String(vocalStyle).toLowerCase() === 'no vocal' || String(songType).toLowerCase() === 'instrumental';

        const cost = getAudioCreditCost({ type: 'music', durationSeconds });

        // Reserve credits before provider call
        const clientRequestId = req.body?.clientRequestId || null;
        const operationId = getGenerationOperationId(req, clientRequestId);
        if (userId && userTier !== 'admin' && req.user?.role !== 'admin') {
            const reservation = await reserveGenerationCredits({
                req, userId, amount: cost,
                reason: `audio_generation:music:${provider}`,
                service: 'audio_generation',
                model: provider,
                operationId,
                metadata: { action: 'music', durationSeconds, clientRequestId }
            });
            if (!reservation.success) {
                return res.status(402).json({
                    success: false, error: reservation.error || 'Insufficient credits',
                    creditsNeeded: cost, purchaseUrl: '/pricing'
                });
            }
            reservationTransactionId = (reservation as any).transactionId;
        }

        const promptParts = generationMode === 'simple'
            ? [ cleanTitle ? `Title: ${cleanTitle}` : '', `Create a complete ${songType}.`, prompt ? `Idea: ${prompt}` : '', 'Automatically write suitable lyrics, melody, arrangement, and production.', isInstrumental ? 'Instrumental only. Do not include vocals.' : '' ]
            : [ cleanTitle ? `Title: ${cleanTitle}` : '', prompt, genre && genre !== 'any' ? `Genre: ${genre}` : '', mood && mood !== 'Any' ? `Mood: ${mood}` : '', tempo && tempo !== 'Auto' ? `Tempo: ${tempo}` : '', language && language !== 'Auto' ? `Language: ${language}` : '', vocalStyle && vocalStyle !== 'Auto' && vocalStyle !== 'No vocal' ? `Vocal style: ${vocalStyle}` : '', songStructure && songStructure !== 'Auto' ? `Structure: ${songStructure}` : '', cleanStyle ? `Style: ${cleanStyle}` : '', cleanLyrics ? `Lyrics:\n${cleanLyrics}` : '', isInstrumental ? 'Instrumental only. Do not include vocals.' : '' ];
        const generationPrompt = promptParts.filter(Boolean).join('\n');
        
        const duration = formatDuration(durationSeconds);
        let audioUrl = '/uploads/audio/test1amix.wav';
        let coverUrl = null;
        let providerUsed = 'mock';
        let metadata: Record<string, any> = { mode: generationMode, mock: true };

        try {
            const musicResult = await callMusic(provider, generationPrompt, { lyrics: cleanLyrics, style: cleanStyle, tags: cleanStyle, title: cleanTitle, durationSeconds: Number(durationSeconds) || 30, musicLengthMs: Math.max(5000, Number(durationSeconds) || 30) * 1000, forceInstrumental: isInstrumental, modelId, model: modelId, outputFormat, songStructure, styleStrength: Number(styleStrength), weirdness: Number(weirdness) });
            const audioBuffer = musicResult?.audio || musicResult;
            audioUrl = await saveAudioBuffer('music', audioBuffer);
            coverUrl = musicResult?.coverUrl || null;
            providerUsed = provider;
            metadata = { mode: generationMode, songId: musicResult?.songId || null, sourceAudioUrl: musicResult?.audioUrl || null };
        } catch (err: any) { console.warn(`[AudioController] Music provider fallback: ${err.message}`); }

        const responseTitle = cleanTitle || titleFromText(generationMode === 'simple' ? songType : generationPrompt);
        const settings = { mode: generationMode, songType, genre, mood, tempo, language, vocalStyle, durationSeconds: Number(durationSeconds) || 30, forceInstrumental: isInstrumental, modelId, outputFormat, songStructure, styleStrength: Number(styleStrength), weirdness: Number(weirdness) };

        const saved = await saveAudioGeneration({ userId, prompt: generationPrompt, title: responseTitle, genre: generationMode === 'simple' ? songType : (genre && genre !== 'any' ? genre : 'Music'), audioUrl, coverUrl, duration, provider: providerUsed, lyrics: cleanLyrics, generationTime: Date.now() - startTime, audioType: 'music', settings, metadata });

        // Commit or release reservation
        let creditsCharged = 0;
        const outcome = { success: providerUsed !== 'mock', kind: 'audio', output: audioUrl, status: 'completed', mock: Boolean(metadata.mock) };
        if (reservationTransactionId) {
            if (isSuccessfulGeneration(outcome)) {
                const committed = await commitGenerationCredits(reservationTransactionId);
                creditsCharged = committed ? cost : 0;
            } else {
                await releaseGenerationCredits(reservationTransactionId).catch(err =>
                    console.error('[AudioController] Credit release error:', err.message)
                );
            }
        }

        res.status(201).json({ success: true, id: saved.id || Date.now().toString(), title: responseTitle, genre: settings.genre, lyrics: cleanLyrics, duration, mood: mood === 'Any' ? '' : mood, prompt: generationPrompt, audio_url: audioUrl, cover_url: coverUrl, provider: providerUsed, audio_type: 'music', settings, metadata, status: 'completed', creditsCharged, remainingCredits: null, created_at: saved.createdAt });
    } catch (err: any) {
        if (err.name === 'ZodError') return res.status(400).json({ error: 'Validation Error', details: err.errors });
        if (typeof reservationTransactionId !== 'undefined' && reservationTransactionId) {
            await releaseGenerationCredits(reservationTransactionId).catch(releaseErr =>
                console.error('[AudioController] Credit release error:', releaseErr.message)
            );
        }
        res.status(500).json({ error: 'Audio generation failed', details: err.message });
    }
};

export const generateVoiceover = async (req: any, res: any) => {
    const startTime = Date.now();
    let reservationTransactionId: any = null;
    try {
        const validated = voiceoverSchema.parse(req.body);
        const { text, provider = 'elevenlabs', voice = 'rachel', stability = 0.5, similarity = 0.75, modelId = 'eleven_multilingual_v2', voiceStyle = 0, speakerBoost = true, outputFormat = 'mp3_44100_128', emotion = 'Default' } = validated;
        const userId = req.user?.id;
        const userTier = req.user?.plan || 'free';
        const cost = getAudioCreditCost({ type: 'tts' });

        // Reserve credits before provider call
        const clientRequestId = req.body?.clientRequestId || null;
        const operationId = getGenerationOperationId(req, clientRequestId);
        if (userId && userTier !== 'admin' && req.user?.role !== 'admin') {
            const reservation = await reserveGenerationCredits({
                req, userId, amount: cost,
                reason: `audio_generation:voiceover:${provider}`,
                service: 'audio_generation',
                model: provider,
                operationId,
                metadata: { action: 'voiceover', clientRequestId }
            });
            if (!reservation.success) {
                return res.status(402).json({
                    success: false, error: reservation.error || 'Insufficient credits',
                    creditsNeeded: cost, purchaseUrl: '/pricing'
                });
            }
            reservationTransactionId = (reservation as any).transactionId;
        }
        
        let formattedScript = String(text).trim();
        if (userId) {
            try {
                const pronunciationsRes = await pool.query('SELECT word, alias FROM audio_pronunciations WHERE user_id = $1', [userId]);
                for (const { word, alias } of pronunciationsRes.rows) {
                    formattedScript = formattedScript.replace(new RegExp(`\\b${word}\\b`, 'gi'), alias);
                }
            } catch (err) {}
        }
        if (emotion && emotion !== 'Default') formattedScript = `[emotion: ${emotion}] ${formattedScript}`;

        const voiceId = VOICE_PRESETS[String(voice).toLowerCase()] || voice;
        let audioUrl = '/uploads/audio/test1amix.wav';
        let providerUsed = 'mock';
        let metadata: Record<string, any> = { source: 'text_to_speech', mock: true, emotion };
        let warning = null;

        try {
            const audioBuffer = await callVoice(provider, formattedScript, { voiceId, modelId, voice_settings: { stability: Number(stability), similarity_boost: Number(similarity), style: Math.max(0, Math.min(Number(voiceStyle) || 0, 1)), use_speaker_boost: Boolean(speakerBoost) }, outputFormat });
            audioUrl = await saveAudioBuffer('voiceover', audioBuffer);
            providerUsed = provider;
            metadata = { source: 'text_to_speech', emotion };
        } catch (err: any) {
            warning = `Speech provider unavailable. ${err.message}`;
            metadata.fallbackReason = err.message;
        }

        const saved = await saveAudioGeneration({ userId, prompt: text, title: titleFromText(text), genre: 'Voiceover', audioUrl, duration: null, provider: providerUsed, lyrics: text, generationTime: Date.now() - startTime, audioType: 'voiceover', voiceId, settings: { stability, similarity, modelId, voiceStyle, speakerBoost, outputFormat }, metadata });

        // Commit or release reservation
        let creditsCharged = 0;
        const outcome = { success: providerUsed !== 'mock', kind: 'audio', output: audioUrl, status: 'completed', mock: Boolean(metadata.mock) };
        if (reservationTransactionId) {
            if (isSuccessfulGeneration(outcome)) {
                const committed = await commitGenerationCredits(reservationTransactionId);
                creditsCharged = committed ? cost : 0;
            } else {
                await releaseGenerationCredits(reservationTransactionId).catch(err =>
                    console.error('[AudioController] Credit release error:', err.message)
                );
            }
        }

        res.status(201).json({ success: true, id: saved.id, title: titleFromText(text), genre: 'Voiceover', prompt: text, lyrics: text, audio_url: audioUrl, provider: providerUsed, audio_type: 'voiceover', voice_id: voiceId, metadata, warning, status: 'completed', creditsCharged });
    } catch (err: any) {
        if (err.name === 'ZodError') return res.status(400).json({ error: 'Validation Error', details: err.errors });
        if (typeof reservationTransactionId !== 'undefined' && reservationTransactionId) {
            await releaseGenerationCredits(reservationTransactionId).catch(releaseErr =>
                console.error('[AudioController] Credit release error:', releaseErr.message)
            );
        }
        res.status(500).json({ error: 'Voiceover generation failed', details: err.message });
    }
};

export const generateTextToSpeech = (req: any, res: any) => generateVoiceover(req, res);

export const generateSoundEffect = async (req: any, res: any) => {
    const startTime = Date.now();
    let reservationTransactionId: any = null;
    try {
        const validated = soundEffectSchema.parse(req.body);
        const { text, durationSeconds = 5, loop = false, promptInfluence = 0.3, modelId = 'eleven_text_to_sound_v2', category = 'Sound Effect', outputFormat = 'mp3_44100_128' } = validated;
        const userId = req.user?.id;
        const userTier = req.user?.plan || 'free';
        const cost = getAudioCreditCost({ type: 'tts' });

        // Reserve credits before provider call
        const clientRequestId = req.body?.clientRequestId || null;
        const operationId = getGenerationOperationId(req, clientRequestId);
        if (userId && userTier !== 'admin' && req.user?.role !== 'admin') {
            const reservation = await reserveGenerationCredits({
                req, userId, amount: cost,
                reason: `audio_generation:sound_effect:elevenlabs`,
                service: 'audio_generation',
                model: 'elevenlabs',
                operationId,
                metadata: { action: 'sound_effect', clientRequestId }
            });
            if (!reservation.success) {
                return res.status(402).json({
                    success: false, error: reservation.error || 'Insufficient credits',
                    creditsNeeded: cost, purchaseUrl: '/pricing'
                });
            }
            reservationTransactionId = (reservation as any).transactionId;
        }

        const cleanDuration = Math.max(1, Math.min(Number(durationSeconds), 22));
        let audioUrl = '/uploads/audio/test1amix.wav';
        let providerUsed = 'mock';
        let metadata: Record<string, any> = { source: 'sound_effect', mock: true };
        let warning = null;

        try {
            const audioBuffer = await callSoundEffect('elevenlabs', text, { durationSeconds: cleanDuration, loop, promptInfluence, modelId, outputFormat, timeout: 120000 });
            audioUrl = await saveAudioBuffer('sound-effect', audioBuffer);
            providerUsed = 'elevenlabs';
            metadata = { source: 'sound_effect', modelId, category, loop, promptInfluence };
        } catch (err: any) {
            warning = err.message;
            metadata.fallbackReason = err.message;
        }

        const title = titleFromText(text);
        const settings = { durationSeconds: cleanDuration, loop, promptInfluence, modelId, outputFormat, category };
        const saved = await saveAudioGeneration({ userId, prompt: text, title, genre: category, audioUrl, duration: formatDuration(cleanDuration), provider: providerUsed, generationTime: Date.now() - startTime, audioType: 'sound_effect', settings, metadata });

        // Commit or release reservation
        let creditsCharged = 0;
        const outcome = { success: providerUsed !== 'mock', kind: 'audio', output: audioUrl, status: 'completed', mock: Boolean(metadata.mock) };
        if (reservationTransactionId) {
            if (isSuccessfulGeneration(outcome)) {
                const committed = await commitGenerationCredits(reservationTransactionId);
                creditsCharged = committed ? cost : 0;
            } else {
                await releaseGenerationCredits(reservationTransactionId).catch(err =>
                    console.error('[AudioController] Credit release error:', err.message)
                );
            }
        }

        res.status(201).json({ success: true, id: saved.id, title, genre: category, prompt: text, audio_url: audioUrl, duration: formatDuration(cleanDuration), provider: providerUsed, audio_type: 'sound_effect', settings, metadata, warning, status: 'completed', creditsCharged });
    } catch (err: any) {
        if (err.name === 'ZodError') return res.status(400).json({ error: 'Validation Error', details: err.errors });
        if (typeof reservationTransactionId !== 'undefined' && reservationTransactionId) {
            await releaseGenerationCredits(reservationTransactionId).catch(releaseErr =>
                console.error('[AudioController] Credit release error:', releaseErr.message)
            );
        }
        res.status(500).json({ error: 'Sound effect failed', details: err.message });
    }
};

export const extendAudioSong = async (req: any, res: any) => {
    try {
        const userId = req.user?.id;
        const { audioId, extendSeconds = 30, prompt = '' } = req.body;
        let originalTrack = null;
        if (audioId) {
            const result = await pool.query(`SELECT * FROM audio_generations WHERE id = $1`, [audioId]);
            originalTrack = result.rows[0];
        }
        const extendedPrompt = `${originalTrack?.prompt || prompt} (extended continuation +${extendSeconds}s)`;
        const musicResult = await callMusic('elevenlabs', extendedPrompt, { musicLengthMs: extendSeconds * 1000 });
        const audioUrl = await saveAudioBuffer('extended', musicResult.audio || musicResult);
        const newDuration = (Number(originalTrack?.duration) || 30) + extendSeconds;
        const saved = await saveAudioGeneration({ userId, prompt: extendedPrompt, title: `${originalTrack?.title || 'Song'} (Extended)`, genre: originalTrack?.genre || 'AI Music', audioUrl, duration: newDuration, provider: 'elevenlabs', audioType: 'music', parentId: originalTrack?.id || null });
        res.json({ success: true, audioUrl, id: saved.id, duration: newDuration });
    } catch (error: any) { res.status(500).json({ error: error.message || 'Failed to extend song' }); }
};

export const generateMultiVoiceDialogue = async (req: any, res: any) => {
    try {
        const userId = req.user?.id;
        const { title = 'Dialogue Scene', script = [] } = req.body;
        if (!Array.isArray(script) || script.length === 0) return res.status(400).json({ error: 'Script lines are required' });

        const audioUploadsDir = getAudioUploadsDir();
        await fs.mkdir(audioUploadsDir, { recursive: true });
        const segmentPaths: any[] = [];

        for (let i = 0; i < script.length; i++) {
            const audioBuf = await callVoice('elevenlabs', script[i].text, { voiceId: script[i].voiceId || VOICE_PRESETS.rachel });
            const segFile = path.join(audioUploadsDir, `line-${i}-${randomUUID()}.mp3`);
            await fs.writeFile(segFile, audioBuf);
            segmentPaths.push(segFile);
        }

        const stitchedFileName = `dialogue-${randomUUID()}.mp3`;
        const stitchedPath = path.join(audioUploadsDir, stitchedFileName);
        // Ensure this works via dynamic import if it's imported correctly in generationService/ffmpegService
        await stitchAudioSegments(segmentPaths, stitchedPath);

        const audioUrl = `/uploads/audio/${stitchedFileName}`;
        const dbRes = await pool.query(`INSERT INTO audio_dialogues (user_id, title, script_json, audio_url, duration) VALUES ($1, $2, $3, $4, $5) RETURNING *`, [userId, title, JSON.stringify(script), audioUrl, script.length * 4]);
        await saveAudioGeneration({ userId, prompt: `Dialogue: ${title}`, title, audioUrl, duration: script.length * 4, audioType: 'dialogue' });
        res.json({ success: true, dialogue: dbRes.rows[0], audioUrl });
    } catch (error: any) { res.status(500).json({ error: error.message || 'Failed to generate dialogue' }); }
};
