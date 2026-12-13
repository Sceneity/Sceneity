import BaseProvider from './baseprovider.js';
import axios from 'axios';
import dotenv from 'dotenv';
import ElevenLabsProvider from './elevenlabsprovider.js';

dotenv.config();

const firstValue = (...values: any[]) => values.find(value => value !== undefined && value !== null && value !== '');

const pickSong = (payload: any) => {
    if (Array.isArray(payload)) return payload[0] || {};
    if (Array.isArray(payload?.data)) return payload.data[0] || {};
    if (Array.isArray(payload?.songs)) return payload.songs[0] || {};
    if (Array.isArray(payload?.clips)) return payload.clips[0] || {};
    if (payload?.data && typeof payload.data === 'object') return payload.data;
    if (payload?.song && typeof payload.song === 'object') return payload.song;
    return payload || {};
};

export default class SunoProvider extends BaseProvider {
  apiKey: any;
  baseUrl: any;
  generatePath: any;
  elevenLabsFallback: any;
    constructor() {
        super('Suno');
        this.apiKey = process.env.SUNO_API_KEY || '';
        this.baseUrl = (process.env.SUNO_API_BASE_URL || 'https://api.sunoapi.org').replace(/\/$/, '');
        this.generatePath = process.env.SUNO_GENERATE_PATH || '/api/v1/generate';
        this.elevenLabsFallback = new ElevenLabsProvider();
    }

    async pollSunoTask(taskId: string, options: Record<string, any> = {}) {
        const intervalMs = Number(options.pollIntervalMs) || 4000;
        const maxAttempts = Number(options.maxPollAttempts) || 60; // 4 minutes

        for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
            try {
                const checkUrl = `${this.baseUrl}/api/v1/task/${taskId}`;
                const checkRes = await axios.get(checkUrl, {
                    headers: {
                        'Authorization': `Bearer ${this.apiKey}`,
                        'x-api-key': this.apiKey
                    },
                    timeout: 20000
                });

                const data = checkRes.data;
                const status = String(data?.status || data?.data?.status || '').toLowerCase();

                if (status === 'completed' || status === 'success' || status === 'complete') {
                    const song = pickSong(data);
                    const audioUrl = firstValue(song.audio_url, song.audioUrl, song.source_audio_url, song.sourceAudioUrl, song.url);
                    if (audioUrl) {
                        return {
                            audioUrl,
                            coverUrl: firstValue(song.image_url, song.imageUrl, song.cover_url),
                            songId: firstValue(song.id, taskId),
                            raw: data
                        };
                    }
                }

                if (status === 'failed' || status === 'error') {
                    throw new Error(data?.error || 'Suno task reported failure');
                }

                await new Promise(r => setTimeout(r, intervalMs));
            } catch (err: any) {
                if (err.message.includes('failure')) throw err;
                await new Promise(r => setTimeout(r, intervalMs));
            }
        }

        throw new Error('Suno music generation timed out waiting for audio rendering');
    }

    async generateMusic(prompt: string, options: Record<string, any> = {}) {
        // 1. Direct Suno API
        if (this.apiKey) {
            try {
                console.log(`[SunoProvider] Generating music: "${prompt}" (Style: ${options.style || 'cinematic'})`);

                const response = await axios.post(
                    `${this.baseUrl}${this.generatePath}`,
                    {
                        prompt,
                        lyrics: options.lyrics || undefined,
                        tags: options.style || options.tags || 'cinematic, ambient, high quality',
                        style: options.style || undefined,
                        title: options.title || 'Sceneity AI Track',
                        make_instrumental: Boolean(options.forceInstrumental ?? true),
                        instrumental: Boolean(options.forceInstrumental ?? true),
                        wait_audio: options.waitAudio ?? false,
                        model: options.model || process.env.SUNO_MODEL || 'chirp-v3.5',
                        duration: options.durationSeconds || 30
                    },
                    {
                        headers: {
                            Authorization: `Bearer ${this.apiKey}`,
                            'x-api-key': this.apiKey,
                            'Content-Type': 'application/json'
                        },
                        timeout: options.timeout || 120000
                    }
                );

                const song = pickSong(response.data);
                let audioUrl = firstValue(song.audio_url, song.audioUrl, song.source_audio_url, song.sourceAudioUrl, song.url);
                const taskId = firstValue(song.task_id, song.id, response.data?.task_id, response.data?.id);

                if (!audioUrl && taskId) {
                    console.log(`[SunoProvider] Task submitted with ID: ${taskId}. Polling for completion...`);
                    const polled = await this.pollSunoTask(taskId, options);
                    audioUrl = polled.audioUrl;
                }

                if (audioUrl) {
                    const audioResponse = await axios.get(audioUrl, {
                        responseType: 'arraybuffer',
                        timeout: 60000
                    });

                    return {
                        audio: audioResponse.data,
                        audioUrl,
                        coverUrl: firstValue(song.image_url, song.imageUrl, song.cover_url),
                        songId: taskId,
                        raw: response.data
                    };
                }
            } catch (err: any) {
                console.warn(`[SunoProvider] Suno API call failed (${err.message}). Trying ElevenLabs fallback...`);
            }
        }

        // 2. ElevenLabs fallback
        if (this.elevenLabsFallback.apiKey) {
            console.log('[SunoProvider] Falling back to ElevenLabs sound synthesis...');
            return await this.elevenLabsFallback.generateSoundEffect(prompt, options);
        }

        // 3. Fallback mock
        return {
            audio: Buffer.from([]),
            audioUrl: 'https://cdn.freesound.org/previews/563/563456_5674468-lq.mp3',
            coverUrl: '',
            songId: 'suno_mock_' + Date.now(),
            raw: { mock: true, prompt }
        };
    }

    async generateCompletion() {
        return 'Suno is a music provider. Use generateMusic instead.';
    }
}
