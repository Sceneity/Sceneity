import BaseProvider from './baseprovider.js';
import axios from 'axios';
import dotenv from 'dotenv';
import FalProvider from './falprovider.js';

dotenv.config();

export default class MidjourneyProvider extends BaseProvider {
  apiKey: any;
  baseUrl: any;
  falFallback: any;
    constructor() {
        super('Midjourney');
        this.apiKey = process.env.MIDJOURNEY_API_KEY || process.env.GOAPI_KEY || '';
        this.baseUrl = process.env.MIDJOURNEY_API_BASE_URL || 'https://api.midjourneyapi.xyz/mj/v2/imagine';
        this.falFallback = new FalProvider();
    }

    async generateImage(prompt: any, options: Record<string, any> = {}) {
        const aspectRatio = options.aspectRatio || options.aspect_ratio || '1:1';
        const formattedPrompt = `${prompt} --ar ${aspectRatio.replace(':', ':')} --v 6.1`;

        // 1. Direct Midjourney API / GoAPI / Imagine API
        if (this.apiKey) {
            try {
                console.log(`[MidjourneyProvider] Submitting Midjourney prompt: "${formattedPrompt}"`);
                const response = await axios.post(this.baseUrl, {
                    prompt: formattedPrompt,
                    process_mode: options.quality === 'fast' ? 'fast' : 'relax'
                }, {
                    headers: {
                        'X-API-KEY': this.apiKey,
                        'Authorization': `Bearer ${this.apiKey}`,
                        'Content-Type': 'application/json'
                    },
                    timeout: 90000
                });

                const taskId = response.data?.task_id || response.data?.id;
                const directUrl = response.data?.image_url || response.data?.url;

                if (directUrl) {
                    return {
                        success: true,
                        provider: 'midjourney',
                        status: 'completed',
                        url: directUrl,
                        image_url: directUrl,
                        jobId: taskId
                    };
                }

                if (taskId) {
                    // Poll for completion
                    for (let i = 0; i < 60; i++) {
                        await new Promise(r => setTimeout(r, 4000));
                        const check = await axios.get(`https://api.midjourneyapi.xyz/mj/v2/fetch?task_id=${taskId}`, {
                            headers: { 'X-API-KEY': this.apiKey }
                        });
                        if (check.data?.status === 'finished' && check.data?.image_url) {
                            return {
                                success: true,
                                provider: 'midjourney',
                                status: 'completed',
                                url: check.data.image_url,
                                image_url: check.data.image_url,
                                jobId: taskId
                            };
                        }
                    }
                }
            } catch (err: any) {
                console.warn(`[MidjourneyProvider] Midjourney direct call failed (${err.message}). Trying Fal Flux fallback...`);
            }
        }

        // 2. Fal.ai Flux fallback
        if (this.falFallback.apiKey) {
            console.log('[MidjourneyProvider] Routing artistic prompt through Fal.ai Flux Pro...');
            return await this.falFallback.generateImage(prompt, {
                ...options,
                model: 'flux-2-pro'
            });
        }

        // 3. Simulated fallback
        return {
            success: true,
            provider: 'midjourney',
            mock: true,
            status: 'completed',
            url: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=1024&q=80',
            image_url: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=1024&q=80',
            jobId: 'mj_sim_' + Date.now(),
            message: 'Simulated Midjourney v6.1 generation'
        };
    }

    async generateCompletion(prompt: any, options: Record<string, any> = {}) {
        return `Midjourney is an image provider. Use generateImage instead. Prompt: ${prompt}`;
    }
}
