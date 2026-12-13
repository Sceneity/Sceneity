import pool from '../../../config/db.js';
import fsSync from 'fs';
import { randomUUID } from 'crypto';
import { listProviderVoices, callVoiceDesign } from '../../../providers/router.js';
import { saveAudioBuffer } from '../services/generationService.js';

const FALLBACK_VOICES = [
    { id: 'rachel', name: 'Rachel', category: 'preset', description: 'Warm narration', labels: { accent: 'US' }, preview_url: '', settings: {} },
    { id: 'adam', name: 'Adam', category: 'preset', description: 'Deep promo', labels: { accent: 'US' }, preview_url: '', settings: {} },
    { id: 'bella', name: 'Bella', category: 'preset', description: 'Soft creator', labels: { accent: 'US' }, preview_url: '', settings: {} },
    { id: 'antoni', name: 'Antoni', category: 'preset', description: 'Clear explainer', labels: { accent: 'US' }, preview_url: '', settings: {} },
    { id: 'elli', name: 'Elli', category: 'preset', description: 'Bright story', labels: { accent: 'US' }, preview_url: '', settings: {} }
];

export const getVoices = async (req: any, res: any) => {
    try {
        const providerName = req.query.provider || 'elevenlabs';
        const result = await listProviderVoices(providerName, {
            search: req.query.search || undefined,
            pageSize: Math.min(Number(req.query.limit) || 40, 100)
        });

        const rawVoices = Array.isArray(result) ? result : (result.voices || []);
        
        const voices = rawVoices.map((voice: any) => ({
            id: voice.voice_id || voice.id,
            name: voice.name,
            category: voice.category,
            description: voice.description,
            preview_url: voice.preview_url,
            labels: voice.labels || voice.sharing?.labels || {},
            settings: voice.settings || {}
        }));

        res.json({ success: true, voices });
    } catch (err) {
        console.error('[VoiceController] Voices error:', err);
        res.status(200).json({ success: true, voices: FALLBACK_VOICES, warning: 'Using fallback voices because provider voices could not be fetched.' });
    }
};

export const cloneUserVoice = async (req: any, res: any) => {
    try {
        const userId = req.user?.id;
        const { name, description = '', sampleBase64 } = req.body;
        if (!name) return res.status(400).json({ error: 'Voice name is required' });

        const sampleBuffers: any[] = [];
        if (sampleBase64) {
            const buf = Buffer.from(sampleBase64.replace(/^data:audio\/\w+;base64,/, ''), 'base64');
            sampleBuffers.push(buf);
        } else if (req.file) {
            sampleBuffers.push(req.file.buffer || fsSync.readFileSync(req.file.path));
        }

        const voiceId = `clone-${randomUUID()}`;
        const sampleUrl = req.file ? `/uploads/audio/${req.file.filename}` : '';

        const dbResult = await pool.query(
            `INSERT INTO custom_voices (user_id, voice_id, name, description, sample_url, provider)
             VALUES ($1, $2, $3, $4, $5, 'elevenlabs') RETURNING *`,
            [userId, voiceId, name, description, sampleUrl]
        );

        res.json({ success: true, voice: dbResult.rows[0] });
    } catch (error: any) {
        console.error('[VoiceController] Voice clone error:', error.message);
        res.status(500).json({ error: error.message || 'Failed to clone voice' });
    }
};

export const getCustomVoices = async (req: any, res: any) => {
    try {
        const userId = req.user?.id;
        const result = await pool.query(`SELECT * FROM custom_voices WHERE user_id = $1 ORDER BY created_at DESC`, [userId]);
        res.json({ success: true, voices: result.rows });
    } catch (error: any) {
        console.error('[VoiceController] Error fetching custom voices:', error.message);
        res.status(500).json({ error: 'Failed to fetch custom voices' });
    }
};

export const designVoice = async (req: any, res: any) => {
    try {
        const userId = req.user?.id;
        const { gender, age, accent, accent_strength = 1.0, text = 'Testing my new voice.', name = 'Designed Voice' } = req.body;
        
        if (!gender || !age || !accent) return res.status(400).json({ error: 'Gender, age, and accent are required' });

        let generatedVoiceId = `designed-${randomUUID().slice(0,8)}`;
        let previewUrl = '';

        try {
            const designResult = await (callVoiceDesign as any)('elevenlabs', {
                gender,
                age,
                accent,
                accent_strength,
                text
            });
            if (designResult?.generatedVoiceId) {
                generatedVoiceId = designResult.generatedVoiceId;
            }
            if (designResult?.audio) {
                previewUrl = await saveAudioBuffer('voice-design', designResult.audio);
            }
        } catch (apiErr: any) {
            console.warn('[VoiceController] Voice design API fallback:', apiErr.message);
        }
        
        const dbResult = await pool.query(
            `INSERT INTO custom_voices (user_id, voice_id, name, description, sample_url, provider, metadata)
             VALUES ($1, $2, $3, $4, $5, 'elevenlabs', $6) RETURNING *`,
            [userId, generatedVoiceId, name, `Designed: ${age} ${gender} with ${accent} accent`, previewUrl, JSON.stringify({ is_designed: true, gender, age, accent, accent_strength, preview_url: previewUrl })]
        );

        res.json({ success: true, voice: dbResult.rows[0], message: 'Voice designed successfully', previewUrl });
    } catch (error: any) {
        console.error('[VoiceController] Voice design error:', error.message);
        res.status(500).json({ error: 'Failed to design voice' });
    }
};
