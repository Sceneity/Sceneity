import BaseProvider from './baseprovider.js';
import axios from 'axios';
import dotenv from 'dotenv';
import FalProvider from './falprovider.js';

dotenv.config();

export default class IdeogramProvider extends BaseProvider {
  apiKey: any;
  baseUrl: any;
  falFallback: any;
    constructor() {
        super('Ideogram');
        this.apiKey = process.env.IDEOGRAM_API_KEY || '';
        this.baseUrl = process.env.IDEOGRAM_API_BASE_URL || 'https://api.ideogram.ai/generate';
        this.falFallback = new FalProvider();
    }

    async generateImage(prompt: any, options: Record<string, any> = {}) {
        const aspectRatio = options.aspectRatio || options.aspect_ratio || 'ASPECT_1_1';
        const model = options.model || 'V_2';

        // 1. Direct Ideogram v2 API
        if (this.apiKey) {
            try {
                console.log(`[IdeogramProvider] Generating image with prompt: "${prompt}"`);

                const payload = {
                    image_request: {
                        prompt,
                        aspect_ratio: aspectRatio === '16:9' ? 'ASPECT_16_9' : aspectRatio === '9:16' ? 'ASPECT_9_16' : 'ASPECT_1_1',
                        model: model === 'V_2_TURBO' ? 'V_2_TURBO' : 'V_2',
                        magic_prompt_option: options.magicPrompt ? 'AUTO' : 'OFF'
                    }
                };

                const response = await axios.post(this.baseUrl, payload, {
                    headers: {
                        'Api-Key': this.apiKey,
                        'Content-Type': 'application/json'
                    },
                    timeout: 90000
                });

                const imageUrl = response.data?.data?.[0]?.url;
                if (imageUrl) {
                    return {
                        success: true,
                        provider: 'ideogram',
                        status: 'completed',
                        url: imageUrl,
                        image_url: imageUrl,
                        message: 'Image generated with Ideogram v2'
                    };
                }
            } catch (err: any) {
                console.warn(`[IdeogramProvider] Ideogram API failed (${err.message}). Trying Fal Flux fallback...`);
            }
        }

        // 2. Fal.ai Flux fallback (excellent typography rendering)
        if (this.falFallback.apiKey) {
            console.log('[IdeogramProvider] Routing typography image through Fal.ai Flux Pro...');
            return await this.falFallback.generateImage(prompt, {
                ...options,
                model: 'flux-2-pro'
            });
        }

        // 3. Simulated fallback
        return {
            success: true,
            provider: 'ideogram',
            mock: true,
            status: 'completed',
            url: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=1024&q=80',
            image_url: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=1024&q=80',
            message: 'Simulated Ideogram image'
        };
    }

    async generateCompletion(prompt: any, options: Record<string, any> = {}) {
        return `Ideogram is an image provider. Use generateImage instead. Prompt: ${prompt}`;
    }
}
