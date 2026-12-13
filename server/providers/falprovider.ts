import axios from 'axios';
import BaseProvider from './baseprovider.js';
import dotenv from 'dotenv';
dotenv.config();

const FAL_FLUX_2_PRO_MODEL_ID = process.env.FAL_FLUX_2_PRO_MODEL_ID || 'fal-ai/flux-pro/v2';
const FLUX_2_PRO_ALIASES = new Set([
    'flux-2-pro',
    'flux2-pro',
    'flux.2-pro',
    'flux-2',
    'flux.2',
    'fal-flux-2-pro',
    'fal-ai/flux-pro/v2'
]);

export default class FalProvider extends BaseProvider {
  apiKey: any;
  baseUrl: any;
    constructor() {
        super('Fal.ai');
        this.apiKey = process.env.FAL_KEY || process.env.FAL_API_KEY || '';
        this.baseUrl = 'https://queue.fal.run';
    }

    getHeaders() {
        return {
            'Authorization': `Key ${this.apiKey}`,
            'Content-Type': 'application/json'
        };
    }

    toImageSize(options: Record<string, any> = {}) {
        const width = Number(options.width) || 1024;
        const height = Number(options.height) || 1024;
        return { width, height };
    }

    extractImageUrl(result: any): string {
        if (!result) return '';
        if (typeof result === 'string') return result;
        if (Array.isArray(result)) return this.extractImageUrl(result[0]);
        return (
            result.images?.[0]?.url ||
            result.image?.url ||
            result.image_url ||
            result.url ||
            result.output?.[0] ||
            ''
        );
    }

    resolveImageModel(options: Record<string, any> = {}) {
        const requestedModel = String(options.model || options.modelId || '').toLowerCase();
        const quality = String(options.quality || '').toLowerCase();
        const hasInputImage = Boolean(options.image);

        if (FLUX_2_PRO_ALIASES.has(requestedModel)) {
            return FAL_FLUX_2_PRO_MODEL_ID;
        }

        if (hasInputImage) {
            return quality === 'hd' || quality === 'ultra'
                ? 'fal-ai/flux/dev/redux'
                : 'fal-ai/flux/schnell/redux';
        }

        if (quality === 'hd') {
            return 'fal-ai/flux/dev';
        }

        if (quality === 'ultra') {
            return 'fal-ai/flux-pro/v1.1';
        }

        return 'fal-ai/flux/schnell';
    }

    async waitForResult(modelId: any, submitResponse: any) {
        const requestId = submitResponse?.request_id;
        const statusUrl = submitResponse?.status_url || `${this.baseUrl}/${modelId}/requests/${requestId}/status`;
        const responseUrl = submitResponse?.response_url || `${this.baseUrl}/${modelId}/requests/${requestId}/response`;

        if (!requestId && !submitResponse?.response_url) {
            return submitResponse;
        }

        for (let attempt = 0; attempt < 60; attempt += 1) {
            const statusResponse = await axios.get(statusUrl, {
                headers: this.getHeaders(),
                proxy: false
            });
            const status = statusResponse.data?.status;

            if (status === 'COMPLETED') {
                const resultResponse = await axios.get(responseUrl, {
                    headers: this.getHeaders(),
                    proxy: false
                });
                return resultResponse.data;
            }

            if (statusResponse.data?.error) {
                throw new Error(statusResponse.data.error);
            }

            await new Promise((resolve) => setTimeout(resolve, 1000));
        }

        throw new Error('Timed out waiting for Fal.ai image generation');
    }

    async generateImage(prompt: any, options: Record<string, any> = {}) {
        try {
            console.log(`[FalProvider] Generating image with prompt: ${prompt}, Options:`, options);

            const hasInputImage = Boolean(options.image);
            const modelId = this.resolveImageModel(options);

            const payload: Record<string, any> = {
                prompt,
                image_size: this.toImageSize(options),
                num_images: 1,
                enable_safety_checker: true,
                output_format: 'jpeg',
                sync_mode: false
            };

            if (hasInputImage) {
                payload.image_url = options.image.startsWith('data:')
                    ? options.image
                    : `data:image/png;base64,${options.image}`;
            }

            const response = await axios.post(`${this.baseUrl}/${modelId}`, payload, {
                headers: this.getHeaders(),
                proxy: false,
                timeout: 60000
            });

            const result = await this.waitForResult(modelId, response.data);
            const imageUrl = this.extractImageUrl(result);
            if (!imageUrl) {
                throw new Error('Fal.ai did not return an image URL');
            }

            return imageUrl;
        } catch (err: any) {
            console.error('Fal Provider Error:', err.response?.data || err.message);
            throw new Error(`Fal.ai Error: ${err.response?.data?.detail || err.message}`);
        }
    }

    /**
     * Perform an image edit (Image-to-Image)
     * @param {string} imageUrl 
     * @param {string} prompt 
     * @param {Object} options { action }
     */
    async editImage(imageUrl: any, prompt: any, options: Record<string, any> = {}) {
        try {
            console.log(`[FalProvider] Editing image with prompt: ${prompt}`);

            // Use Flux Pro for Image-to-Image
            const modelId = 'fal-ai/flux-pro/v1/img2img';

            const payload = {
                image_url: imageUrl,
                prompt: prompt,
                strength: Number.isFinite(Number(options.strength)) ? Number(options.strength) : 0.85,
            };



            const response = await axios.post(`${this.baseUrl}/${modelId}`, payload, {
                headers: this.getHeaders(),
                proxy: false,
                timeout: 60000
            });

            const result = await this.waitForResult(modelId, response.data);
            const generatedImageUrl = this.extractImageUrl(result);
            if (!generatedImageUrl) {
                throw new Error('Fal.ai did not return an edited image URL');
            }

            return generatedImageUrl;
        } catch (err: any) {
            console.error('Fal Provider Error:', err.response?.data || err.message);
            throw new Error(`Fal.ai Error: ${err.response?.data?.detail || err.message}`);
        }
    }

    /**
     * Perform generative fill (inpaint) using mask
     * @param {string} imageUrl 
     * @param {string} maskUrl 
     * @param {string} prompt 
     */
    async inpaintImage(imageUrl: any, maskUrl: any, prompt: any, options: Record<string, any> = {}) {
        try {
            const quality = options.quality || 'premium';
            const modelId = options.modelId || (quality === 'standard'
                ? 'fal-ai/qwen-image-edit/inpaint'
                : 'fal-ai/flux-pro/v1/fill');

            console.log(`[FalProvider] Inpainting image with prompt: "${prompt}" using model ${modelId}`);

            const payload = {
                image_url: imageUrl,
                mask_url: maskUrl,
                prompt: prompt
            };

            const response = await axios.post(`${this.baseUrl}/${modelId}`, payload, {
                headers: this.getHeaders(),
                proxy: false,
                timeout: 60000
            });

            const result = await this.waitForResult(modelId, response.data);
            const generatedImageUrl = this.extractImageUrl(result);
            if (!generatedImageUrl) {
                throw new Error('Fal.ai did not return an inpainted image URL');
            }

            return generatedImageUrl;
        } catch (err: any) {
            console.error('Fal Inpaint Error:', err.response?.data || err.message);
            throw new Error(`Fal.ai Inpaint Error: ${err.response?.data?.detail || err.message}`);
        }
    }

    async upscaleImage(imageUrl: any, scale = 2, options: Record<string, any> = {}) {
        try {
            console.log(`[FalProvider] Upscaling image (${scale}x)...`);

            const modelId = options.modelId || 'fal-ai/creative-upscaler';

            const enginePrompts = {
                portrait: 'hyperrealistic portrait, fine skin pores, crisp iris reflections, natural hair strands',
                architecture: 'photorealistic architecture, sharp structural lines, glass and marble reflections',
                nature: 'lush nature landscape, vibrant foliage, crystal clear water, atmospheric depth',
                cgi_3d: 'octane render, unreal engine 5, raytraced lighting, 3D specular highlights',
                anime: 'masterpiece illustration, clean vector lineart, vibrant anime aesthetics',
            };

            const enrichedPrompt = [
                options.prompt,
                (enginePrompts as Record<string, string>)[options.engine],
                'masterpiece, ultra-high resolution, 8k, photorealistic details'
            ].filter(Boolean).join(', ');

            const creativityVal = typeof options.creativity === 'number'
                ? Math.max(0.1, Math.min(1.0, options.creativity / 100))
                : 0.4;

            const resemblanceVal = typeof options.resemblance === 'number'
                ? Math.max(0.1, Math.min(1.0, options.resemblance / 100))
                : 0.8;

            const payload = {
                image_url: imageUrl,
                scale: Math.max(1, Math.min(8, Number(scale) || 2)),
                prompt: enrichedPrompt,
                creativity: creativityVal,
                resemblance: resemblanceVal,
            };

            const response = await axios.post(`${this.baseUrl}/${modelId}`, payload, {
                headers: this.getHeaders(),
                proxy: false,
                timeout: 180000
            });

            const result = await this.waitForResult(modelId, response.data);
            const upscaledUrl = this.extractImageUrl(result);
            if (!upscaledUrl) {
                throw new Error('Fal.ai did not return an upscaled image URL');
            }

            return upscaledUrl;
        } catch (err: any) {
            console.error('Fal Upscale Error:', err.response?.data || err.message);
            throw new Error(`Fal.ai Upscale Error: ${err.response?.data?.detail || err.message}`);
        }
    }

    async relightImage(imageUrl: any, options: Record<string, any> = {}) {
        try {
            const { angle = 45, preset = 'golden_hour', intensity = 70, color = '#ffa94d', prompt = '' } = options;
            console.log(`[FalProvider] Relighting image with preset "${preset}" at ${angle}°...`);

            const getDirectionText = (deg: any) => {
                const norm = ((Number(deg) % 360) + 360) % 360;
                if (norm >= 337.5 || norm < 22.5) return 'top / overhead';
                if (norm >= 22.5 && norm < 67.5) return 'top-right';
                if (norm >= 67.5 && norm < 112.5) return 'right side';
                if (norm >= 112.5 && norm < 157.5) return 'bottom-right';
                if (norm >= 157.5 && norm < 202.5) return 'bottom / under';
                if (norm >= 202.5 && norm < 247.5) return 'bottom-left';
                if (norm >= 247.5 && norm < 292.5) return 'left side';
                return 'top-left';
            };

            const dirText = getDirectionText(Number(angle) || 45);
            const presetDescriptions = {
                golden_hour: 'warm golden hour sunlight, sunset rim lighting, soft glowing amber tones',
                studio_soft: 'professional photographic studio softbox lighting, clean neutral illumination, balanced fill light',
                neon_cyber: 'cyberpunk neon lighting, vibrant dual-tone cyan and magenta glow, dark moody ambiance',
                moody_rim: 'high-contrast edge rim light, dramatic silhouette, deep cinematic shadows',
                moonlight: 'cool moonlight night illumination, deep celestial blue shadows, atmospheric dusk',
                dramatic_spot: 'focused cinematic spotlight beam, high dynamic range, crisp cast shadows',
            };

            const relightPrompt = [
                `relight subject with ${(presetDescriptions as Record<string, string>)[preset] || 'studio lighting'}`,
                `primary light source coming from ${dirText}`,
                `light tint color ${color}`,
                prompt,
                'masterpiece, ultra-high quality, photorealistic, seamless natural lighting integration'
            ].filter(Boolean).join(', ');

            return await this.editImage(imageUrl, relightPrompt, {
                strength: Math.max(0.2, Math.min(0.8, (Number(intensity) || 70) / 100)),
            });
        } catch (err: any) {
            console.error('Fal Relight Error:', err.response?.data || err.message);
            throw new Error(`Fal.ai Relight Error: ${err.response?.data?.detail || err.message}`);
        }
    }

    async removeBackground(imageUrl: any) {
        try {
            console.log(`[FalProvider] Removing image background...`);

            const modelId = 'fal-ai/bria/rmbg-2';

            const payload = {
                image_url: imageUrl
            };

            const response = await axios.post(`${this.baseUrl}/${modelId}`, payload, {
                headers: this.getHeaders(),
                proxy: false,
                timeout: 60000
            });

            const result = await this.waitForResult(modelId, response.data);
            const imageWithoutBackground = this.extractImageUrl(result);
            if (!imageWithoutBackground) {
                throw new Error('Fal.ai did not return a background-removed image URL');
            }

            return imageWithoutBackground;
        } catch (err: any) {
            console.error('Fal Remove Background Error:', err.response?.data || err.message);
            throw new Error(`Fal.ai Remove Background Error: ${err.response?.data?.detail || err.message}`);
        }
    }

    /**
     * Style transfer using Flux image-to-image
     * @param {string} imageUrl
     * @param {string} stylePrompt
     * @param {Object} options
     */
    async styleTransfer(imageUrl: any, stylePrompt: any, options: Record<string, any> = {}) {
        try {
            console.log(`[FalProvider] Applying style transfer: "${stylePrompt}"`);

            const modelId = 'fal-ai/flux-general/image-to-image';

            const payload = {
                image_url: imageUrl,
                prompt: stylePrompt,
                strength: Number.isFinite(Number(options.strength)) ? Number(options.strength) : 0.75,
            };

            const response = await axios.post(`${this.baseUrl}/${modelId}`, payload, {
                headers: this.getHeaders(),
                proxy: false,
                timeout: 120000
            });

            const result = await this.waitForResult(modelId, response.data);
            const styledUrl = this.extractImageUrl(result);
            if (!styledUrl) {
                throw new Error('Fal.ai did not return a styled image URL');
            }

            return styledUrl;
        } catch (err: any) {
            console.error('Fal Style Transfer Error:', err.response?.data || err.message);
            throw new Error(`Fal.ai Style Transfer Error: ${err.response?.data?.detail || err.message}`);
        }
    }

    /**
     * Face enhancement / restoration using GPEN
     * @param {string} imageUrl
     */
    async faceEnhance(imageUrl: any) {
        try {
            console.log(`[FalProvider] Enhancing faces...`);

            const modelId = 'fal-ai/gpen';

            const payload = {
                image_url: imageUrl
            };

            const response = await axios.post(`${this.baseUrl}/${modelId}`, payload, {
                headers: this.getHeaders(),
                proxy: false,
                timeout: 60000
            });

            const result = await this.waitForResult(modelId, response.data);
            const enhancedUrl = this.extractImageUrl(result);
            if (!enhancedUrl) {
                throw new Error('Fal.ai did not return a face-enhanced image URL');
            }

            return enhancedUrl;
        } catch (err: any) {
            console.error('Fal Face Enhance Error:', err.response?.data || err.message);
            throw new Error(`Fal.ai Face Enhance Error: ${err.response?.data?.detail || err.message}`);
        }
    }

    /**
     * Colorize a black-and-white or desaturated photo
     * @param {string} imageUrl
     */
    async colorize(imageUrl: any) {
        try {
            console.log(`[FalProvider] Colorizing image...`);

            const modelId = 'fal-ai/colorize-photo';

            const payload = {
                image_url: imageUrl
            };

            const response = await axios.post(`${this.baseUrl}/${modelId}`, payload, {
                headers: this.getHeaders(),
                proxy: false,
                timeout: 60000
            });

            const result = await this.waitForResult(modelId, response.data);
            const colorizedUrl = this.extractImageUrl(result);
            if (!colorizedUrl) {
                throw new Error('Fal.ai did not return a colorized image URL');
            }

            return colorizedUrl;
        } catch (err: any) {
            console.error('Fal Colorize Error:', err.response?.data || err.message);
            throw new Error(`Fal.ai Colorize Error: ${err.response?.data?.detail || err.message}`);
        }
    }

    /**
     * Subject masking and semantic segmentation using SAM 2 / SAM 3 / EVF-SAM
     * Supports selecting: face, hair, clothing, background, subject, or point/box prompts
     * @param {string} imageUrl
     * @param {Object} options
     */
    async segmentImage(imageUrl: any, options: Record<string, any> = {}) {
        try {
            const { target = 'subject', prompt = '', points = null, box = null, model = 'fal-ai/evf-sam' } = options;
            console.log(`[FalProvider] Segmenting image with target: "${target}", custom prompt: "${prompt}"`);

            const targetPrompts = {
                face: 'human face, facial features, eyes, nose, lips, cheeks, skin',
                hair: 'human head hair, hair strands, hairstyle',
                clothing: 'clothes, clothing, shirt, dress, jacket, pants, skirt, outfit, coat, suit',
                background: 'background scenery, backdrop, room, sky, wall, exterior, environment',
                subject: 'main person, human body, full subject, foreground character',
            };

            const resolvedPrompt = prompt || (targetPrompts as Record<string, string>)[target] || target;

            let modelId = model || 'fal-ai/evf-sam';
            let payload: Record<string, any> = {
                image_url: imageUrl,
            };

            if (points && Array.isArray(points) && points.length > 0) {
                // Interactive SAM 2 point prompt
                modelId = 'fal-ai/sam-2';
                payload = {
                    image_url: imageUrl,
                    points: points.map(p => ({
                        x: Number(p.x),
                        y: Number(p.y),
                        label: Number(p.label ?? 1),
                    })),
                };
            } else if (box && typeof box === 'object') {
                modelId = 'fal-ai/sam-2';
                payload = {
                    image_url: imageUrl,
                    box: [Number(box.x1 || 0), Number(box.y1 || 0), Number(box.x2 || 1), Number(box.y2 || 1)],
                };
            } else {
                // Open-vocabulary referring expression segmentation via EVF-SAM / SAM
                modelId = 'fal-ai/evf-sam';
                payload = {
                    image_url: imageUrl,
                    prompt: resolvedPrompt,
                };
            }

            const response = await axios.post(`${this.baseUrl}/${modelId}`, payload, {
                headers: this.getHeaders(),
                proxy: false,
                timeout: 60000,
            });

            const result = await this.waitForResult(modelId, response.data);
            const maskUrl = result?.mask?.url || result?.image?.url || this.extractImageUrl(result);

            if (!maskUrl) {
                throw new Error('Fal.ai did not return a segmentation mask URL');
            }

            return maskUrl;
        } catch (err: any) {
            console.error('Fal Segment Image Error:', err.response?.data || err.message);
            throw new Error(`Fal.ai Segmentation Error: ${err.response?.data?.detail || err.message}`);
        }
    }

    /**
     * Extract video URL from Fal video output
     */
    extractVideoUrl(result: any) {
        if (!result) return null;
        if (typeof result === 'string') return result;
        if (result.video?.url) return result.video.url;
        if (result.video_url) return result.video_url;
        if (result.url) return result.url;
        if (Array.isArray(result.videos) && result.videos[0]?.url) return result.videos[0].url;
        if (Array.isArray(result.output) && result.output[0]?.url) return result.output[0].url;
        if (Array.isArray(result.output) && typeof result.output[0] === 'string') return result.output[0];
        return null;
    }

    /**
     * Resolve video model based on options
     */
    resolveVideoModel(options: Record<string, any> = {}) {
        const requestedModel = String(options.model || '').toLowerCase();
        const hasStartImage = Boolean(options.imageUrl || options.image_url || options.image || options.startImageUrl);

        if (requestedModel.includes('kling-pro') || requestedModel.includes('kling_pro')) {
            return hasStartImage ? 'fal-ai/kling-video/v1.5/pro/image-to-video' : 'fal-ai/kling-video/v1.5/pro/text-to-video';
        }
        if (requestedModel.includes('kling')) {
            return hasStartImage ? 'fal-ai/kling-video/v1.5/standard/image-to-video' : 'fal-ai/kling-video/v1.5/standard/text-to-video';
        }
        if (requestedModel.includes('luma')) {
            return hasStartImage ? 'fal-ai/luma-dream-machine/image-to-video' : 'fal-ai/luma-dream-machine';
        }
        if (requestedModel.includes('wan')) {
            return hasStartImage ? 'fal-ai/wan/v2.1/image-to-video' : 'fal-ai/wan/v2.1/text-to-video';
        }
        if (requestedModel.includes('minimax') || requestedModel.includes('hailuo')) {
            return 'fal-ai/minimax/video-01';
        }
        return hasStartImage ? 'fal-ai/kling-video/v1.5/standard/image-to-video' : 'fal-ai/kling-video/v1.5/standard/text-to-video';
    }

    /**
     * Generate Video (Text-to-Video or Image-to-Video)
     */
    async generateVideo(prompt: any, options: Record<string, any> = {}) {
        if (!this.apiKey) {
            console.warn('[FalProvider] No API key configured, returning simulated video result');
            return {
                success: true,
                provider: 'fal',
                mock: true,
                status: 'completed',
                url: 'https://www.w3schools.com/html/mov_bbb.mp4',
                video_url: 'https://www.w3schools.com/html/mov_bbb.mp4',
                jobId: 'fal_mock_' + Date.now()
            };
        }

        try {
            const modelId = this.resolveVideoModel(options);
            const startImage = options.imageUrl || options.image_url || options.image || options.startImageUrl;
            const endImage = options.endImageUrl || options.end_image_url;

            const payload: Record<string, any> = {
                prompt,
                aspect_ratio: options.aspectRatio || options.aspect_ratio || '16:9',
                duration: String(options.duration || 5),
            };

            if (startImage) {
                payload.image_url = startImage;
            }
            if (endImage) {
                payload.end_image_url = endImage;
            }

            console.log(`[FalProvider] Calling video endpoint ${modelId} with prompt: "${prompt}"`);

            const response = await axios.post(`${this.baseUrl}/${modelId}`, payload, {
                headers: this.getHeaders(),
                proxy: false,
                timeout: 180000
            });

            const result = await this.waitForResult(modelId, response.data);
            const videoUrl = this.extractVideoUrl(result);

            if (!videoUrl) {
                console.error('[FalProvider] Video response did not contain video URL:', JSON.stringify(result));
                throw new Error('Fal.ai did not return a valid video URL');
            }

            return {
                success: true,
                provider: 'fal',
                status: 'completed',
                url: videoUrl,
                video_url: videoUrl,
                jobId: response.data?.request_id || 'fal_' + Date.now()
            };
        } catch (err: any) {
            console.error('[FalProvider] Video generation error:', err.response?.data || err.message);
            throw new Error(`Fal.ai Video Error: ${err.response?.data?.detail || err.message}`);
        }
    }

    /**
     * Get status of a queued request
     */
    async getStatus(request_id: any) {
        try {
            const response = await axios.get(`${this.baseUrl}/fal-ai/flux/schnell/requests/${request_id}/status`, {
                headers: this.getHeaders(),
                proxy: false
            });
            return response.data;
        } catch (err) {
            throw err;
        }
    }
}



