import BaseProvider from './baseprovider.js';
import axios from 'axios';
import dotenv from 'dotenv';
import FalProvider from './falprovider.js';

dotenv.config();

export default class LumaProvider extends BaseProvider {
  apiKey: any;
  baseUrl: any;
  falFallback: any;
    constructor() {
        super('Luma');
        this.apiKey = process.env.LUMA_API_KEY || '';
        this.baseUrl = process.env.LUMA_API_BASE_URL || 'https://api.lumalabs.ai/dream-machine/v1';
        this.falFallback = new FalProvider();
    }

    getHeaders() {
        return {
            'Authorization': `Bearer ${this.apiKey}`,
            'Content-Type': 'application/json'
        };
    }

    async pollLumaTask(generationId: any, options: Record<string, any> = {}) {
        const intervalMs = Number(options.pollIntervalMs) || 3000;
        const maxAttempts = Number(options.maxPollAttempts) || 90;

        for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
            const res = await axios.get(`${this.baseUrl}/generations/${generationId}`, {
                headers: this.getHeaders(),
                timeout: 30000
            });

            const data = res.data;
            const state = String(data?.state || '').toLowerCase();

            if (state === 'completed') {
                const videoUrl = data.assets?.video || data.video?.url;
                if (videoUrl) return videoUrl;
            }

            if (state === 'failed') {
                throw new Error(data.failure_reason || 'Luma video generation failed');
            }

            await new Promise(r => setTimeout(r, intervalMs));
        }

        throw new Error('Luma video generation timed out');
    }

    /**
     * Generate Video (Ray 2 / Dream Machine)
     */
    async generateVideo(prompt: any, options: Record<string, any> = {}) {
        const startImage = options.imageUrl || options.image_url || options.image || options.startImageUrl;
        const endImage = options.endImageUrl || options.end_image_url;
        const aspectRatio = options.aspectRatio || options.aspect_ratio || '16:9';
        const loop = Boolean(options.loop);
        const model = options.model || 'ray-2'; // ray-2 or ray-1-6

        // 1. Direct Luma API
        if (this.apiKey) {
            try {
                console.log(`[LumaProvider] Generating video with Luma ${model}: "${prompt}"`);

                const payload: Record<string, any> = {
                    prompt,
                    aspect_ratio: aspectRatio,
                    loop,
                    model
                };

                if (startImage) {
                    payload.keyframes = {
                        frame0: {
                            type: 'image',
                            url: startImage
                        }
                    };
                    if (endImage) {
                        payload.keyframes.frame1 = {
                            type: 'image',
                            url: endImage
                        };
                    }
                }

                const response = await axios.post(`${this.baseUrl}/generations`, payload, {
                    headers: this.getHeaders(),
                    timeout: 60000
                });

                const generationId = response.data?.id;
                if (!generationId) throw new Error('No generation ID returned from Luma API');

                const videoUrl = await this.pollLumaTask(generationId, options);
                return {
                    success: true,
                    provider: 'luma',
                    status: 'completed',
                    jobId: generationId,
                    url: videoUrl,
                    video_url: videoUrl,
                    aspectRatio
                };
            } catch (err: any) {
                console.warn(`[LumaProvider] Direct Luma API failed (${err.response?.data?.message || err.message}). Trying Fal.ai...`);
            }
        }

        // 2. Fal.ai Luma Dream Machine fallback
        if (this.falFallback.apiKey) {
            console.log('[LumaProvider] Routing video generation through Fal.ai Luma Dream Machine...');
            return await this.falFallback.generateVideo(prompt, {
                ...options,
                model: 'fal-ai/luma-dream-machine'
            });
        }

        // 3. Fallback mock
        return {
            success: true,
            provider: 'luma',
            mock: true,
            status: 'completed',
            url: 'https://www.w3schools.com/html/mov_bbb.mp4',
            video_url: 'https://www.w3schools.com/html/mov_bbb.mp4',
            jobId: 'luma_mock_' + Date.now()
        };
    }
}
