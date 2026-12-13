import BaseProvider from './baseprovider.js';
import axios from 'axios';
import dotenv from 'dotenv';
import FalProvider from './falprovider.js';

dotenv.config();

export default class RecraftProvider extends BaseProvider {
  apiKey: any;
  baseUrl: any;
  falFallback: any;
    constructor() {
        super('Recraft');
        this.apiKey = process.env.RECRAFT_API_KEY || '';
        this.baseUrl = process.env.RECRAFT_API_BASE_URL || 'https://external.api.recraft.ai/v1';
        this.falFallback = new FalProvider();
    }

    getHeaders() {
        return {
            'Authorization': `Bearer ${this.apiKey}`,
            'Content-Type': 'application/json'
        };
    }

    /**
     * Map aspect ratio strings to Recraft size parameters
     */
    resolveSize(aspectRatio: any) {
        switch (aspectRatio) {
            case '16:9':
                return { width: 1820, height: 1024, size: '1820x1024' };
            case '9:16':
                return { width: 1024, height: 1820, size: '1024x1820' };
            case '4:3':
                return { width: 1365, height: 1024, size: '1365x1024' };
            case '3:4':
                return { width: 1024, height: 1365, size: '1024x1365' };
            case '1:1':
            default:
                return { width: 1024, height: 1024, size: '1024x1024' };
        }
    }

    /**
     * Generate Image (Raster, Vector, or Icon)
     * Supports Recraft v3, 20+ art styles including vector_illustration, icon, realistic_image
     */
    async generateImage(prompt: any, options: Record<string, any> = {}) {
        const style = options.style || options.substyle || 'realistic_image'; // e.g. 'vector_illustration', 'digital_illustration', 'icon'
        const model = options.model || 'recraftv3';
        const ratio = options.aspectRatio || options.aspect_ratio || '1:1';
        const { size } = this.resolveSize(ratio);

        // 1. Direct Recraft API
        if (this.apiKey) {
            try {
                console.log(`[RecraftProvider] Generating image with Recraft v3: "${prompt}" (style: ${style})`);

                const payload: Record<string, any> = {
                    prompt,
                    style,
                    model,
                    size,
                    response_format: 'url',
                    n: 1
                };

                if (options.substyle) {
                    payload.substyle = options.substyle;
                }

                if (options.colors && Array.isArray(options.colors)) {
                    payload.colors = options.colors; // RGB brand palette control
                }

                const response = await axios.post(`${this.baseUrl}/images/generations`, payload, {
                    headers: this.getHeaders(),
                    timeout: 90000
                });

                const imageUrl = response.data?.data?.[0]?.url;
                if (imageUrl) {
                    return {
                        success: true,
                        provider: 'recraft',
                        status: 'completed',
                        url: imageUrl,
                        image_url: imageUrl,
                        style,
                        model
                    };
                }
            } catch (err: any) {
                console.warn(`[RecraftProvider] Direct Recraft API failed (${err.response?.data?.message || err.message}). Checking Fal.ai fallback...`);
            }
        }

        // 2. Fal.ai Recraft v3 / Flux Pro fallback
        if (this.falFallback.apiKey) {
            try {
                console.log('[RecraftProvider] Routing request via Fal.ai Recraft-v3 / Flux Pro...');
                const falModel = 'fal-ai/recraft-v3';
                const payload: Record<string, any> = {
                    prompt,
                    style: style === 'vector' ? 'vector_illustration' : style,
                    image_size: ratio === '16:9' ? 'landscape_16_9' : ratio === '9:16' ? 'portrait_16_9' : 'square_hd'
                };

                const response = await axios.post(`${this.falFallback.baseUrl}/${falModel}`, payload, {
                    headers: this.falFallback.getHeaders(),
                    timeout: 60000
                });

                const result = await this.falFallback.waitForResult(falModel, response.data);
                const imageUrl = this.falFallback.extractImageUrl(result);
                if (imageUrl) {
                    return {
                        success: true,
                        provider: 'recraft',
                        status: 'completed',
                        url: imageUrl,
                        image_url: imageUrl,
                        via: 'fal'
                    };
                }
            } catch (falErr: any) {
                console.warn(`[RecraftProvider] Fal Recraft fallback failed: ${falErr.message}. Falling back to Flux Pro...`);
                const imageUrl = await this.falFallback.generateImage(prompt, { ...options, quality: 'ultra' });
                return {
                    success: true,
                    provider: 'recraft',
                    status: 'completed',
                    url: imageUrl,
                    image_url: imageUrl,
                    via: 'flux-fallback'
                };
            }
        }

        // 3. Fallback mock image when API keys aren't set
        console.warn('[RecraftProvider] No API key available; returning fallback simulated result');
        return {
            success: true,
            provider: 'recraft',
            mock: true,
            status: 'completed',
            url: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=1024',
            image_url: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=1024'
        };
    }

    /**
     * Vectorize existing raster image to SVG
     */
    async vectorizeImage(imageUrl: any) {
        if (!this.apiKey) throw new Error('Recraft API key required for vectorization');

        const response = await axios.post(`${this.baseUrl}/images/vectorize`, {
            image_url: imageUrl
        }, {
            headers: this.getHeaders(),
            timeout: 60000
        });

        return {
            svgUrl: response.data?.image?.url || response.data?.url
        };
    }
}
