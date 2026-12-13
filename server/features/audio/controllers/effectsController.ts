import pool from '../../../config/db.js';
import path from 'path';
import { resolveLocalAudioPath, saveAudioGeneration, getAudioUploadsDir } from '../services/generationService.js';
import { titleFromText } from '../utils/audioFormatting.js';
import { chargeAudioCredits } from '../services/creditService.js';
import { processAudioFile, generate8DSpatialAudio } from '../services/ffmpegAudioService.js';
import { CREDIT_COSTS } from '../../../config/pricing.js';

const AUDIO_ENHANCE_PRESETS = {
    voice_clean: { voice_enhance: true, noise_reduction: true, normalize_vol: true, compressor: { enabled: true, threshold: -18, ratio: 3 }, eq: { bass: -1, mid: 2, treble: 1 } },
    podcast: { voice_enhance: true, noise_reduction: true, normalize_vol: true, fade_in: 0.05, fade_out: 0.1, compressor: { enabled: true, threshold: -16, ratio: 4 }, eq: { bass: 1, mid: 2, treble: 1 } },
    cinematic: { voice_enhance: false, noise_reduction: false, normalize_vol: true, compressor: { enabled: true, threshold: -12, ratio: 2 }, eq: { bass: 2, mid: 0, treble: 2 } },
    loud_social: { voice_enhance: true, noise_reduction: true, normalize_vol: true, compressor: { enabled: true, threshold: -14, ratio: 5 }, eq: { bass: 0, mid: 3, treble: 2 } },
};

const buildEnhanceEffects = (preset = 'voice_clean', overrides: Record<string, any> = {}) => ({ ...((AUDIO_ENHANCE_PRESETS as Record<string, any>)[preset] || AUDIO_ENHANCE_PRESETS.voice_clean), ...(overrides || {}) });

export const enhanceAudio = async (req: any, res: any) => {
    const startTime = Date.now();
    try {
        const userId = req.user?.id;
        const { id, audioUrl, preset = 'voice_clean', effects = {} } = req.body;

        if (!userId) return res.status(401).json({ error: 'Authentication required' });
        if (!id && !audioUrl) return res.status(400).json({ error: 'Audio id or audioUrl is required' });

        let source = null;
        if (id) {
            const { rows } = await pool.query(`SELECT id, prompt, title, genre, audio_url, duration, provider, lyrics, voice_id, settings, metadata FROM audio_generations WHERE id = $1 AND user_id = $2 LIMIT 1`, [id, userId]);
            source = rows[0] || null;
            if (!source) return res.status(404).json({ error: 'Audio not found' });
        }

        const sourceUrl = audioUrl || source?.audio_url;
        if (!sourceUrl) return res.status(400).json({ error: 'Selected audio has no playable file' });

        const localPath = await resolveLocalAudioPath(sourceUrl, req);
        const selectedEffects = buildEnhanceEffects(preset, effects);
        const processedPath = await processAudioFile(localPath, selectedEffects);
        const processedUrl = `/uploads/audio/${path.basename(processedPath)}`;
        const title = `${source?.title || titleFromText(source?.prompt || 'Audio')} enhanced`;

        const saved = await saveAudioGeneration({ userId, prompt: source?.prompt || `Enhance audio with ${preset}`, title, genre: source?.genre === 'Sound Effect' ? 'Enhanced Sound Effect' : 'Enhanced Voice', audioUrl: processedUrl, duration: source?.duration || null, provider: 'ffmpeg', lyrics: source?.lyrics || '', generationTime: Date.now() - startTime, audioType: source?.genre === 'Sound Effect' ? 'sound_effect_enhanced' : 'voice_enhanced', voiceId: source?.voice_id || null, settings: selectedEffects, metadata: { ...(source?.metadata || {}), sourceAudioId: source?.id || null, sourceAudioUrl: sourceUrl, enhancementPreset: preset }, parentId: source?.id || null });

        let creditCharge: any = null;
        if (userId && req.user?.role !== 'admin' && req.user?.plan !== 'admin') {
            creditCharge = await chargeAudioCredits(req, res, CREDIT_COSTS.audio_cleanup || 10, 'api_call:audio_enhance', { success: true, kind: 'audio', output: processedUrl, status: 'completed' }, saved.id);
            if (!creditCharge) return;
        }

        res.status(201).json({ success: true, id: saved.id || Date.now().toString(), title, genre: source?.genre === 'Sound Effect' ? 'Enhanced Sound Effect' : 'Enhanced Voice', prompt: source?.prompt || `Enhance audio with ${preset}`, audio_url: processedUrl, duration: source?.duration || null, provider: 'ffmpeg', generationTime: Date.now() - startTime, status: 'completed', settings: selectedEffects, audio_type: source?.genre === 'Sound Effect' ? 'sound_effect_enhanced' : 'voice_enhanced', metadata: { enhancementPreset: preset, parentId: source?.id || null }, created_at: saved.createdAt, creditsCharged: creditCharge?.charged || 0, remainingCredits: creditCharge?.remainingCredits ?? null });
    } catch (err: any) {
        console.error('[EffectsController] Enhance error:', err);
        res.status(500).json({ error: 'Audio enhancement failed', details: err.message, creditsCharged: 0 });
    }
};

export const getAudioEffects = async (req: any, res: any) => {
    try {
        const { clipId } = req.params;
        if (!clipId) return res.status(400).json({ error: 'clipId is required' });
        const result = await pool.query('SELECT * FROM audio_effects WHERE clip_id = $1 ORDER BY created_at DESC LIMIT 1', [clipId]);
        res.json({ success: true, data: result.rows.length > 0 ? result.rows[0] : null });
    } catch (error) { res.status(500).json({ error: 'Failed to retrieve audio effects' }); }
};

export const saveAudioEffects = async (req: any, res: any) => {
    try {
        const { project_id, clip_id, volume, fade_in, fade_out, noise_reduction, voice_enhance, normalize_vol, eq, compressor } = req.body;
        if (!project_id || !clip_id) return res.status(400).json({ error: 'project_id and clip_id are required' });
        const result = await pool.query(`INSERT INTO audio_effects (id, project_id, clip_id, volume, fade_in, fade_out, noise_reduction, voice_enhance, normalize_vol, eq, compressor) VALUES (gen_random_uuid(), $1, $2, $3, $4, $5, $6, $7, $8, $9, $10) RETURNING *`, [project_id, clip_id, volume ?? 1, fade_in ?? 0, fade_out ?? 0, noise_reduction ?? false, voice_enhance ?? false, normalize_vol ?? true, eq ?? {}, compressor ?? {}]);
        res.json({ success: true, data: result.rows[0] });
    } catch (error) { res.status(500).json({ error: 'Failed to save audio effects' }); }
};

export const processAudioWithEffects = async (req: any, res: any) => {
    try {
        const { audioUrl, effects } = req.body;
        if (!audioUrl) return res.status(400).json({ error: 'audioUrl is required' });
        const localPath = await resolveLocalAudioPath(audioUrl, req);
        const processedPath = await processAudioFile(localPath, effects);
        res.json({ success: true, audioUrl: `/uploads/audio/${path.basename(processedPath)}` });
    } catch (error) { res.status(500).json({ error: 'Failed to process audio with effects' }); }
};

export const processSpatial8DAudio = async (req: any, res: any) => {
    try {
        const { audioUrl, speed = 0.12, reverb = 'hall' } = req.body;
        if (!audioUrl) return res.status(400).json({ error: 'audioUrl is required' });
        const fileName = audioUrl.split('/uploads/audio/').pop();
        const localPath = path.resolve(getAudioUploadsDir(), fileName);
        const spatialPath: any = await generate8DSpatialAudio(localPath, { speed, reverb });
        res.json({ success: true, audioUrl: `/uploads/audio/${path.basename(spatialPath)}`, speed, reverb });
    } catch (error) { res.status(500).json({ error: 'Failed to generate 8D audio' }); }
};
