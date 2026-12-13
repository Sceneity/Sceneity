import FreesoundProvider from '../../../providers/freesoundprovider.js';
import { saveAudioStream, saveAudioGeneration } from '../services/generationService.js';
import { titleFromText, formatDuration } from '../utils/audioFormatting.js';

const freesoundProvider = new FreesoundProvider();

export const searchFreesoundAudio = async (req: any, res: any) => {
    try {
        const query = String(req.query.query || '').trim();
        const page = Math.max(1, Number(req.query.page) || 1);
        if (!query) return res.status(400).json({ error: 'Search query is required.' });

        const data = await freesoundProvider.searchSounds({ query, page, pageSize: 12 });
        res.json({ success: true, ...data });
    } catch (err: any) {
        const status = /configured|api key/i.test(err.message) ? 503 : 500;
        res.status(status).json({ error: 'Freesound search failed', details: err.response?.data?.detail || err.message });
    }
};

export const importFreesoundAudio = async (req: any, res: any) => {
    const startTime = Date.now();
    try {
        const { previewUrl, name, freesoundId, username, license, sourceUrl, duration, tags = [] } = req.body;
        const userId = req.user?.id;
        if (!previewUrl || typeof previewUrl !== 'string' || !name || typeof name !== 'string') return res.status(400).json({ error: 'Preview URL and name are required.' });

        const stream = await freesoundProvider.downloadPreview(previewUrl);
        const audioUrl = await saveAudioStream('freesound', stream);
        const title = titleFromText(name);

        const saved = await saveAudioGeneration({ userId, prompt: name, title, genre: 'Sound Effect', audioUrl, duration: formatDuration(duration), provider: 'freesound', generationTime: Date.now() - startTime, audioType: 'sound_effect', settings: {}, metadata: { freesoundId, username, license, sourceUrl, tags, previewUrl } });

        res.status(201).json({ success: true, id: saved.id || String(Date.now()), title, genre: 'Sound Effect', prompt: name, audio_url: audioUrl, duration: formatDuration(duration), provider: 'freesound', generationTime: Date.now() - startTime, audio_type: 'sound_effect', settings: {}, metadata: { freesoundId, username, license, sourceUrl, tags, previewUrl }, created_at: saved.createdAt });
    } catch (err: any) {
        const status = /configured|api key/i.test(err.message) ? 503 : 500;
        res.status(status).json({ error: 'Freesound import failed', details: err.response?.data?.detail || err.message });
    }
};
