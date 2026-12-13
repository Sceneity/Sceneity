import BaseProvider from './baseprovider.js';
import axios from 'axios';
import dotenv from 'dotenv';
import FalProvider from './falprovider.js';

dotenv.config();

export default class KlingProvider extends BaseProvider {
  accessKey: any;
  secretKey: any;
  baseUrl: any;
  falFallback: any;
    constructor() {
        super('Kling');
        this.accessKey = process.env.KLING_ACCESS_KEY || process.env.KLING_API_KEY || '';
        this.secretKey = process.env.KLING_SECRET_KEY || '';
        this.baseUrl = process.env.KLING_API_BASE_URL || 'https://api.klingai.com/v1';
        this.falFallback = new FalProvider();
    }

    getHeaders() {
        return {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${this.accessKey}`
        };
    }

    async pollKlingTask(taskId: any, options: Record<string, any> = {}) {
        const intervalMs = Number(options.pollIntervalMs) || 4000;
        const maxAttempts = Number(options.maxPollAttempts) || 90;

        for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
            const res = await axios.get(`${this.baseUrl}/videos/text2video/${taskId}`, {
                headers: this.getHeaders(),
                timeout: 30000
            });

            const data = res.data?.data || res.data;
            const status = String(data?.task_status || data?.status || '').toLowerCase();

            if (status === 'succeed' || status === 'success' || status === 'completed') {
                const videoUrl = data.task_result?.videos?.[0]?.url || data.video_url || data.url;
                if (videoUrl) return videoUrl;
            }

            if (status === 'failed' || status === 'fail') {
                throw new Error(data.task_status_msg || data.error || 'Kling video generation task failed');
            }

            await new Promise(r => setTimeout(r, intervalMs));
        }

        throw new Error('Kling video generation timed out');
    }

    async generateVideo(prompt: any, options: Record<string, any> = {}) {
        const hasStartImage = Boolean(options.imageUrl || options.image_url || options.image || options.startImageUrl);
        const duration = Number(options.duration) || 5;
        const mode = options.quality === 'pro' || options.model?.includes('pro') ? 'pro' : 'std';
        const aspectRatio = options.aspectRatio || options.aspect_ratio || '16:9';

        // 1. If native Kling credentials are provided
        if (this.accessKey) {
            try {
                console.log(`[KlingProvider] Submitting native Kling task: "${prompt}" (Mode: ${mode})`);
                const endpoint = hasStartImage
                    ? `${this.baseUrl}/videos/image2video`
                    : `${this.baseUrl}/videos/text2video`;

                const payload = {
                    model_name: 'kling-v1-5',
                    prompt,
                    negative_prompt: options.negativePrompt || 'blurry, low quality, distortion',
                    mode,
                    duration: duration >= 10 ? '10' : '5',
                    aspect_ratio: aspectRatio,
                    ...(hasStartImage ? { image: options.imageUrl || options.image || options.startImageUrl } : {})
                };

                const submitRes = await axios.post(endpoint, payload, {
                    headers: this.getHeaders(),
                    timeout: 60000
                });

                const taskId = submitRes.data?.data?.task_id || submitRes.data?.task_id;
                if (!taskId) {
                    throw new Error('Kling API did not return a task_id');
                }

                const videoUrl = await this.pollKlingTask(taskId, options);
                return {
                    success: true,
                    provider: 'kling',
                    status: 'completed',
                    url: videoUrl,
                    video_url: videoUrl,
                    jobId: taskId
                };
            } catch (err: any) {
                console.warn(`[KlingProvider] Native Kling API call failed (${err.message}). Trying Fal fallback...`);
            }
        }

        // 2. Fallback to Fal.ai Kling routing
        if (this.falFallback.apiKey) {
            console.log('[KlingProvider] Routing Kling request through Fal.ai provider...');
            return await this.falFallback.generateVideo(prompt, {
                ...options,
                model: mode === 'pro' ? 'kling-pro' : 'kling'
            });
        }

        // 3. Fallback simulation
        console.warn('[KlingProvider] No API key configured. Returning simulated video.');
        return {
            success: true,
            provider: 'kling',
            mock: true,
            status: 'completed',
            url: 'https://www.w3schools.com/html/mov_bbb.mp4',
            video_url: 'https://www.w3schools.com/html/mov_bbb.mp4',
            jobId: 'kling_sim_' + Date.now(),
            message: 'Simulated Kling video response.'
        };
    }

    async generateCompletion(prompt: any, options: Record<string, any> = {}) {
        return `Kling is a video provider. Use generateVideo instead. Prompt: ${prompt}`;
    }
}
