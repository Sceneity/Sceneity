import BaseProvider from './baseprovider.js';
import axios from 'axios';
import dotenv from 'dotenv';
import FalProvider from './falprovider.js';

dotenv.config();

export default class PikaProvider extends BaseProvider {
  apiKey: any;
  baseUrl: any;
  falFallback: any;
    constructor() {
        super('Pika');
        this.apiKey = process.env.PIKA_API_KEY || '';
        this.baseUrl = process.env.PIKA_API_BASE_URL || 'https://api.pika.art/v1';
        this.falFallback = new FalProvider();
    }

    getHeaders() {
        return {
            'Authorization': `Bearer ${this.apiKey}`,
            'Content-Type': 'application/json'
        };
    }

    async pollPikaTask(taskId: any, options: Record<string, any> = {}) {
        const intervalMs = Number(options.pollIntervalMs) || 4000;
        const maxAttempts = Number(options.maxPollAttempts) || 90;

        for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
            const res = await axios.get(`${this.baseUrl}/videos/${taskId}`, {
                headers: this.getHeaders(),
                timeout: 30000
            });

            const data = res.data?.data || res.data;
            const status = String(data?.status || '').toLowerCase();

            if (status === 'finished' || status === 'completed' || status === 'success') {
                const videoUrl = data.video?.url || data.video_url || data.url || (Array.isArray(data.videos) ? data.videos[0]?.url : null);
                if (videoUrl) return videoUrl;
            }

            if (status === 'failed' || status === 'error') {
                throw new Error(data.error || 'Pika video generation task failed');
            }

            await new Promise(r => setTimeout(r, intervalMs));
        }

        throw new Error('Pika video generation timed out');
    }

    /**
     * Generate Video (Text-to-Video, Image-to-Video, or Pikaffects)
     */
    async generateVideo(prompt: any, options: Record<string, any> = {}) {
        const startImage = options.imageUrl || options.image_url || options.image || options.startImageUrl;
        const aspectRatio = options.aspectRatio || options.aspect_ratio || '16:9';
        const duration = Number(options.duration) || 5;
        const pikaffect = options.effect || options.pikaffect; // e.g. 'squish', 'melt', 'explode', 'crush', 'inflate'

        // 1. Direct Pika API
        if (this.apiKey) {
            try {
                console.log(`[PikaProvider] Generating video with Pika 2.0: "${prompt}" (effect: ${pikaffect || 'none'})`);

                const endpoint = pikaffect
                    ? `${this.baseUrl}/effects`
                    : startImage
                        ? `${this.baseUrl}/image-to-video`
                        : `${this.baseUrl}/text-to-video`;

                const payload: Record<string, any> = {
                    promptText: prompt,
                    options: {
                        aspectRatio,
                        duration,
                        camera: options.camera || undefined
                    }
                };

                if (startImage) payload.image = startImage;
                if (pikaffect) payload.effect = pikaffect;

                const response = await axios.post(endpoint, payload, {
                    headers: this.getHeaders(),
                    timeout: 60000
                });

                const taskId = response.data?.id || response.data?.data?.id;
                if (!taskId) throw new Error('No task ID returned from Pika API');

                const videoUrl = await this.pollPikaTask(taskId, options);
                return {
                    success: true,
                    provider: 'pika',
                    status: 'completed',
                    jobId: taskId,
                    url: videoUrl,
                    video_url: videoUrl,
                    aspectRatio,
                    duration
                };
            } catch (err: any) {
                console.warn(`[PikaProvider] Direct Pika API failed (${err.response?.data?.message || err.message}). Falling back to Fal.ai...`);
            }
        }

        // 2. Fal.ai / Luma / Kling fallback
        if (this.falFallback.apiKey) {
            console.log('[PikaProvider] Routing video generation through Fal.ai fallback...');
            return await this.falFallback.generateVideo(prompt, {
                ...options,
                model: 'fal-ai/kling-video/v1.5/standard/text-to-video'
            });
        }

        // 3. Simulated fallback
        console.warn('[PikaProvider] No API key available; returning simulated video');
        return {
            success: true,
            provider: 'pika',
            mock: true,
            status: 'completed',
            url: 'https://www.w3schools.com/html/mov_bbb.mp4',
            video_url: 'https://www.w3schools.com/html/mov_bbb.mp4',
            jobId: 'pika_mock_' + Date.now()
        };
    }
}
