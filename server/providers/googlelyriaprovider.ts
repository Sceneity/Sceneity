import BaseProvider from './baseprovider.js';
import axios from 'axios';
import dotenv from 'dotenv';
import SunoProvider from './sunoprovider.js';
import ElevenLabsProvider from './elevenlabsprovider.js';

dotenv.config();

export default class GoogleLyriaProvider extends BaseProvider {
  apiKey: any;
  projectId: any;
  location: any;
  sunoFallback: any;
  elevenLabsFallback: any;
    constructor() {
        super('Google Lyria');
        this.apiKey = process.env.GOOGLE_LYRIA_API_KEY || process.env.GEMINI_API_KEY || '';
        this.projectId = process.env.GOOGLE_CLOUD_PROJECT || '';
        this.location = process.env.GOOGLE_CLOUD_LOCATION || 'us-central1';
        this.sunoFallback = new SunoProvider();
        this.elevenLabsFallback = new ElevenLabsProvider();
    }

    /**
     * Generate Music via Google DeepMind Lyria / MusicFX / Vertex Audio API
     */
    async generateMusic(prompt: any, options: Record<string, any> = {}) {
        const durationSeconds = Number(options.durationSeconds || options.duration) || 30;
        const genre = options.genre || options.style || 'instrumental';
        const negativePrompt = options.negativePrompt || '';

        // 1. If direct Google Vertex / DeepMind Audio endpoint configured
        if (this.apiKey && this.projectId) {
            try {
                console.log(`[GoogleLyriaProvider] Generating music with Google Lyria: "${prompt}"...`);

                const endpoint = `https://${this.location}-aiplatform.googleapis.com/v1/projects/${this.projectId}/locations/${this.location}/publishers/google/models/music-lyria:predict`;

                const response = await axios.post(endpoint, {
                    instances: [{
                        prompt,
                        duration_seconds: durationSeconds,
                        genre,
                        negative_prompt: negativePrompt
                    }],
                    parameters: {
                        sample_count: 1
                    }
                }, {
                    headers: {
                        'Authorization': `Bearer ${this.apiKey}`,
                        'Content-Type': 'application/json'
                    },
                    timeout: 120000
                });

                const audioBase64 = response.data?.predictions?.[0]?.bytesBase64Encoded;
                if (audioBase64) {
                    return {
                        success: true,
                        provider: 'google-lyria',
                        status: 'completed',
                        audioBuffer: Buffer.from(audioBase64, 'base64'),
                        genre,
                        duration: durationSeconds
                    };
                }
            } catch (err: any) {
                console.warn(`[GoogleLyriaProvider] Direct Lyria API call failed (${err.message}). Trying Suno/ElevenLabs fallback...`);
            }
        }

        // 2. High-quality Suno AI Music fallback
        if (this.sunoFallback.apiKey) {
            console.log('[GoogleLyriaProvider] Routing music generation via Suno AI...');
            return await this.sunoFallback.generateMusic(prompt, options);
        }

        // 3. ElevenLabs Music fallback
        if (this.elevenLabsFallback.apiKey) {
            console.log('[GoogleLyriaProvider] Routing music generation via ElevenLabs Music...');
            const result = await this.elevenLabsFallback.generateMusic(prompt, options);
            return {
                success: true,
                provider: 'google-lyria',
                via: 'elevenlabs',
                status: 'completed',
                audio: result.audio
            };
        }

        // 4. Mock fallback
        console.warn('[GoogleLyriaProvider] No API key available; returning mock music audio');
        return {
            success: true,
            provider: 'google-lyria',
            mock: true,
            status: 'completed',
            audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3',
            url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3'
        };
    }
}
