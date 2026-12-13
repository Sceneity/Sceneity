import BaseProvider from './baseprovider.js';
import axios from 'axios';
import dotenv from 'dotenv';
import FalProvider from './falprovider.js';

dotenv.config();

export default class GoogleVeoProvider extends BaseProvider {
  apiKey: any;
  projectId: any;
  location: any;
  falFallback: any;
    constructor() {
        super('GoogleVeo');
        this.apiKey = process.env.GOOGLE_VEO_API_KEY || process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || '';
        this.projectId = process.env.GOOGLE_CLOUD_PROJECT || '';
        this.location = process.env.GOOGLE_CLOUD_LOCATION || 'us-central1';
        this.falFallback = new FalProvider();
    }

    async generateVideo(prompt: any, options: Record<string, any> = {}) {
        const hasStartImage = Boolean(options.imageUrl || options.image_url || options.image || options.startImageUrl);
        const duration = Number(options.duration) || 5;
        const aspectRatio = options.aspectRatio || options.aspect_ratio || '16:9';
        const resolution = options.resolution || '720p';

        // 1. If Google API Key / Vertex AI credentials configured, try Google Veo endpoint
        if (this.apiKey) {
            try {
                console.log(`[GoogleVeoProvider] Submitting video request: "${prompt}" (Duration: ${duration}s, Ratio: ${aspectRatio})`);

                const endpoint = this.projectId
                    ? `https://${this.location}-aiplatform.googleapis.com/v1/projects/${this.projectId}/locations/${this.location}/publishers/google/models/veo-2.0-generate-001:predict`
                    : `https://generativelanguage.googleapis.com/v1beta/models/veo-2.0-generate-001:predict?key=${this.apiKey}`;

                const payload = {
                    instances: [
                        {
                            prompt,
                            ...(hasStartImage ? { image: { bytesBase64Encoded: options.image || options.imageUrl } } : {})
                        }
                    ],
                    parameters: {
                        aspectRatio,
                        durationSeconds: duration,
                        sampleCount: 1,
                        fps: 24,
                        personGeneration: 'allow_adult',
                    }
                };

                const headers = {
                    'Content-Type': 'application/json',
                    ...(this.projectId ? { 'Authorization': `Bearer ${this.apiKey}` } : {})
                };

                const response = await axios.post(endpoint, payload, { headers, timeout: 180000 });
                const videoBytes = response.data?.predictions?.[0]?.bytesBase64Encoded;
                const videoUri = response.data?.predictions?.[0]?.videoUri || response.data?.predictions?.[0]?.uri;

                if (videoUri) {
                    return {
                        success: true,
                        provider: 'googleveo',
                        status: 'completed',
                        url: videoUri,
                        video_url: videoUri,
                        jobId: 'veo_' + Date.now()
                    };
                }

                if (videoBytes) {
                    const dataUrl = `data:video/mp4;base64,${videoBytes}`;
                    return {
                        success: true,
                        provider: 'googleveo',
                        status: 'completed',
                        url: dataUrl,
                        video_url: dataUrl,
                        jobId: 'veo_' + Date.now()
                    };
                }
            } catch (err: any) {
                console.warn(`[GoogleVeoProvider] Native Veo call failed (${err.message}). Attempting Fal.ai fallback...`);
            }
        }

        // 2. Fallback to Fal.ai video routing
        if (this.falFallback.apiKey) {
            console.log('[GoogleVeoProvider] Routing via Fal.ai video engine...');
            return await this.falFallback.generateVideo(prompt, {
                ...options,
                model: 'kling-pro'
            });
        }

        // 3. Clean simulated response if no API keys are present
        console.warn('[GoogleVeoProvider] No API keys configured. Returning simulated video response.');
        return {
            success: true,
            provider: 'googleveo',
            mock: true,
            status: 'completed',
            url: 'https://www.w3schools.com/html/mov_bbb.mp4',
            video_url: 'https://www.w3schools.com/html/mov_bbb.mp4',
            jobId: 'veo_sim_' + Date.now(),
            message: 'Simulated Google Veo response. Configure GOOGLE_VEO_API_KEY or FAL_KEY for production generation.'
        };
    }

    async generateCompletion(prompt: any, options: Record<string, any> = {}) {
        return `Google Veo is a video provider. Use generateVideo instead. Prompt: ${prompt}`;
    }
}
