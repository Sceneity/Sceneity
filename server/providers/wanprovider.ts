import BaseProvider from './baseprovider.js';
import axios from 'axios';
import dotenv from 'dotenv';
import FalProvider from './falprovider.js';

dotenv.config();

export default class WanProvider extends BaseProvider {
  apiKey: any;
  baseUrl: any;
  falFallback: any;
    constructor() {
        super('Wan');
        this.apiKey = process.env.WAN_API_KEY || process.env.DASHSCOPE_API_KEY || '';
        this.baseUrl = process.env.WAN_API_BASE_URL || 'https://dashscope.aliyuncs.com/api/v1/services/aigc/video-generation/generation';
        this.falFallback = new FalProvider();
    }

    async generateVideo(prompt: any, options: Record<string, any> = {}) {
        const hasStartImage = Boolean(options.imageUrl || options.image_url || options.image || options.startImageUrl);
        const duration = Number(options.duration) || 5;
        const resolution = options.resolution || '720p';

        // 1. Direct native Wan 2.1 API (Alibaba DashScope / Wan)
        if (this.apiKey) {
            try {
                console.log(`[WanProvider] Submitting native Wan 2.1 video generation: "${prompt}"`);
                const payload = {
                    model: hasStartImage ? 'wan2.1-i2v-plus' : 'wan2.1-t2v-plus',
                    input: {
                        prompt,
                        ...(hasStartImage ? { img_url: options.imageUrl || options.image || options.startImageUrl } : {})
                    },
                    parameters: {
                        size: resolution === '1080p' ? '1920*1080' : '1280*720',
                        duration
                    }
                };

                const res = await axios.post(this.baseUrl, payload, {
                    headers: {
                        'Authorization': `Bearer ${this.apiKey}`,
                        'Content-Type': 'application/json',
                        'X-DashScope-Async': 'enable'
                    },
                    timeout: 60000
                });

                const taskId = res.data?.output?.task_id;
                if (taskId) {
                    // Poll task status
                    for (let i = 0; i < 90; i++) {
                        await new Promise(r => setTimeout(r, 4000));
                        const checkRes = await axios.get(`https://dashscope.aliyuncs.com/api/v1/tasks/${taskId}`, {
                            headers: { 'Authorization': `Bearer ${this.apiKey}` }
                        });
                        const status = checkRes.data?.output?.task_status;
                        if (status === 'SUCCEEDED') {
                            const videoUrl = checkRes.data?.output?.video_url;
                            if (videoUrl) {
                                return {
                                    success: true,
                                    provider: 'wan',
                                    status: 'completed',
                                    url: videoUrl,
                                    video_url: videoUrl,
                                    jobId: taskId
                                };
                            }
                        } else if (status === 'FAILED') {
                            throw new Error(checkRes.data?.output?.message || 'Wan task failed');
                        }
                    }
                }
            } catch (err: any) {
                console.warn(`[WanProvider] Native Wan call failed (${err.message}). Trying Fal fallback...`);
            }
        }

        // 2. Fal.ai Wan 2.1 endpoint fallback
        if (this.falFallback.apiKey) {
            console.log('[WanProvider] Routing Wan 2.1 generation through Fal.ai provider...');
            return await this.falFallback.generateVideo(prompt, {
                ...options,
                model: 'wan'
            });
        }

        // 3. Simulated fallback
        return {
            success: true,
            provider: 'wan',
            mock: true,
            status: 'completed',
            url: 'https://www.w3schools.com/html/mov_bbb.mp4',
            video_url: 'https://www.w3schools.com/html/mov_bbb.mp4',
            jobId: 'wan_sim_' + Date.now(),
            message: 'Simulated Wan 2.1 video generation'
        };
    }

    async generateCompletion(prompt: any, options: Record<string, any> = {}) {
        return `Wan is a video provider. Use generateVideo instead. Prompt: ${prompt}`;
    }
}
