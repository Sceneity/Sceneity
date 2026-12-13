import BaseProvider from './baseprovider.js';
import axios from 'axios';
import dotenv from 'dotenv';

dotenv.config();

const DEFAULT_FLUX_MODEL = 'flux-dev';
const SCHNELL_ALIASES = new Set(['flux-1-schnell', 'schnell', 'flux-schnell']);

export default class FluxProvider extends BaseProvider {
  apiKey: any;
  baseUrl: any;
    constructor() {
        super('Flux');
        this.apiKey = process.env.FLUX_API_KEY || process.env.BFL_API_KEY || '';
        this.baseUrl = 'https://api.bfl.ai/v1';
    }

    async generateImage(prompt: any, options: Record<string, any> = {}) {
        if (!this.apiKey) {
            throw new Error('Flux API Key is not configured (FLUX_API_KEY or BFL_API_KEY)');
        }

        console.log(`[FluxProvider] Generating image with prompt: "${prompt}"`);

        // BFL image dimensions must be multiples of 32.
        const width = Math.round((options.width || 1024) / 32) * 32;
        const height = Math.round((options.height || 1024) / 32) * 32;

        // BFL does not expose a /flux-1-schnell endpoint. Keep old Schnell aliases
        // working by routing them to the supported fast FLUX.1 [dev] API endpoint.
        const requestedModel = String(options.model || DEFAULT_FLUX_MODEL).toLowerCase();
        let model = DEFAULT_FLUX_MODEL;
        if (requestedModel === 'flux-1-pro' || requestedModel === 'flux-pro' || requestedModel === 'pro') {
            model = 'flux-pro-1.1';
        } else if (requestedModel === 'flux-1-dev' || requestedModel === 'flux-dev' || requestedModel === 'dev') {
            model = DEFAULT_FLUX_MODEL;
        } else if (SCHNELL_ALIASES.has(requestedModel)) {
            console.warn('[FluxProvider] BFL API has no FLUX Schnell endpoint; using flux-dev endpoint for this request.');
            model = DEFAULT_FLUX_MODEL;
        }

        console.log(`[FluxProvider] Using model: ${model}`);

        // If image-to-image is requested
        let requestPayload: Record<string, any> = {
            prompt,
            width,
            height,
            output_format: 'jpeg'
        };

        if (options.image) {
            console.log(`[FluxProvider] Using image prompt with model: ${model}`);
            // BFL's FLUX.1 [dev] endpoint expects raw base64 without a data-URI prefix.
            requestPayload.image_prompt = options.image.replace(/^data:image\/[a-zA-Z0-9.+-]+;base64,/, '');
        }

        try {
            // 1. Submit task
            const submitResponse = await axios.post(`${this.baseUrl}/${model}`, requestPayload, {
                headers: {
                    'x-key': this.apiKey,
                    'Content-Type': 'application/json'
                }
            });

            const { id } = submitResponse.data;
            if (!id) {
                throw new Error('No task ID returned from Flux API');
            }

            console.log(`[FluxProvider] Task submitted, ID: ${id}. Polling...`);

            // 2. Poll for the result
            const pollingUrl = submitResponse.data.polling_url || `${this.baseUrl}/get_result?id=${id}`;
            let attempts = 0;
            const maxAttempts = 60; // 60 seconds max timeout

            while (attempts < maxAttempts) {
                const pollResponse = await axios.get(pollingUrl, {
                    headers: { 'x-key': this.apiKey }
                });

                const data = pollResponse.data;
                const statusLower = (data.status || '').toLowerCase();

                if (statusLower === 'ready') {
                    const imageUrl = data.result?.sample;
                    if (!imageUrl) {
                        throw new Error('Image URL is missing in the ready result');
                    }
                    console.log(`[FluxProvider] Image generation successful: ${imageUrl}`);
                    return imageUrl;
                } else if (statusLower === 'failed' || statusLower === 'error') {
                    throw new Error(`Flux API generation failed: ${data.error || 'Unknown error'}`);
                }

                // Wait 1 second before polling again
                await new Promise(resolve => setTimeout(resolve, 1000));
                attempts++;
            }

            throw new Error('Flux image generation timed out after 60 seconds');

        } catch (err: any) {
            console.error('[FluxProvider] Generation error:', err.response?.data || err.message);
            throw new Error(`Flux API Error: ${err.response?.data?.detail || err.message}`);
        }
    }

    async generateCompletion(prompt: any, options: Record<string, any> = {}) {
        return `Flux is an image provider. Use generateImage instead. Prompt: ${prompt}`;
    }
}
