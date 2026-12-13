import axios from 'axios';
import FormData from 'form-data';
import BaseProvider from './baseprovider.js';
import dotenv from 'dotenv';

dotenv.config();

export default class StabilityProvider extends BaseProvider {
  apiKey: any;
  baseUrl: any;
    constructor() {
        super('Stability AI');
        this.apiKey = process.env.STABILITY_API_KEY || '';
        this.baseUrl = 'https://api.stability.ai/v1/generation';
    }

    async generateCompletion(prompt: any, options: Record<string, any> = {}) {
        return await this.generateImage(prompt, options);
    }

    async editImage(imageBase64: any, prompt: any, options: Record<string, any> = {}) {
        try {
            if (!this.apiKey) {
                throw new Error('Stability API Key is missing');
            }

            console.log(`[StabilityProvider] Editing image (Image-to-Image) with prompt: ${prompt}`);

            const base64Data = imageBase64.split(',')[1] || imageBase64;
            const imageBuffer = Buffer.from(base64Data, 'base64');

            const formData = new FormData();
            formData.append('image', imageBuffer, { filename: 'init_image.png' });
            formData.append('prompt', prompt);
            formData.append('mode', 'image-to-image');
            formData.append('model', 'sd3-medium');
            formData.append('strength', options.strength || 0.65);
            formData.append('output_format', 'png');

            const response = await axios.post(
                'https://api.stability.ai/v2beta/stable-image/generate/sd3',
                formData,
                {
                    headers: {
                        Authorization: `Bearer ${this.apiKey}`,
                        Accept: 'image/*',
                        ...formData.getHeaders()
                    },
                    responseType: 'arraybuffer',
                    proxy: false
                }
            );

            const resultImage = Buffer.from(response.data).toString('base64');
            return `data:image/png;base64,${resultImage}`;
        } catch (err: any) {
            console.error('Stability Edit Image Error:', err.response?.data?.toString() || err.message);
            throw err;
        }
    }

    // =========================
    // STABLE IMAGE CORE (V2BETA)
    // =========================
    async generateImage(prompt: any, options: Record<string, any> = {}) {
        try {
            if (!this.apiKey) {
                throw new Error('Stability API Key is missing');
            }

            console.log(`[StabilityProvider] Generating image with V2beta Core API`);

            const formData = new FormData();
            formData.append('prompt', prompt);
            formData.append('output_format', 'png');

            if (options.negative_prompt) {
                formData.append('negative_prompt', options.negative_prompt);
            }

            // Stability V2 API uses aspect_ratio: "1:1", "16:9", "21:9", "2:3", "3:2", "4:5", "5:4", "9:16", "9:21"
            let aspectRatio = '1:1';
            const w = options.width || 1024;
            const h = options.height || 1024;
            const ratio = w / h;

            if (Math.abs(ratio - 1) < 0.1) aspectRatio = '1:1';
            else if (Math.abs(ratio - 1.77) < 0.1) aspectRatio = '16:9';
            else if (Math.abs(ratio - 0.56) < 0.1) aspectRatio = '9:16';
            else if (Math.abs(ratio - 0.66) < 0.1) aspectRatio = '2:3';
            else if (Math.abs(ratio - 1.5) < 0.1) aspectRatio = '3:2';
            else if (Math.abs(ratio - 0.8) < 0.1) aspectRatio = '4:5';
            else if (Math.abs(ratio - 1.25) < 0.1) aspectRatio = '5:4';
            else if (Math.abs(ratio - 2.33) < 0.1) aspectRatio = '21:9';

            if (options.image) {
                const imageBuffer = Buffer.from(options.image, 'base64');
                formData.append('image', imageBuffer, { filename: 'init_image.png' });
                formData.append('strength', options.strength || 0.65);
                console.log(`[StabilityProvider] Using image-to-image (strength: ${options.strength || 0.65})`);
            } else {
                formData.append('aspect_ratio', aspectRatio);
            }

            if (options.style_preset) {
                formData.append('style_preset', options.style_preset);
            }

            const response = await axios.post(
                'https://api.stability.ai/v2beta/stable-image/generate/core',
                formData,
                {
                    headers: {
                        Authorization: `Bearer ${this.apiKey}`,
                        Accept: 'image/*',
                        ...formData.getHeaders()
                    },
                    responseType: 'arraybuffer',
                    proxy: false
                }
            );

            const base64Image = Buffer.from(response.data).toString('base64');
            let resultUrl = `data:image/png;base64,${base64Image}`;

            // If quality is high (2k/4k), we can chain an upscale here or let the controller handle it
            // For now, let's return the Core result which is high quality but not 4k yet
            return resultUrl;
        } catch (err: any) {
            console.error('Stability Generate Error:', err.response?.data?.toString() || err.message);
            throw err;
        }
    }

    // =========================
    // REMOVE BACKGROUND (V2BETA)
    // =========================
    async removeBackground(imageBase64: any) {
        try {
            if (!this.apiKey) {
                throw new Error('Stability API Key is missing');
            }

            console.log('[StabilityProvider] Removing background...');

            const base64Data = imageBase64.split(',')[1] || imageBase64;
            const imageBuffer = Buffer.from(base64Data, 'base64');

            const formData = new FormData();
            formData.append('image', imageBuffer, { filename: 'image.png' });
            formData.append('output_format', 'png');

            const response = await axios.post(
                'https://api.stability.ai/v2beta/stable-image/edit/remove-background',
                formData,
                {
                    headers: {
                        Authorization: `Bearer ${this.apiKey}`,
                        Accept: 'image/*',
                        ...formData.getHeaders()
                    },
                    responseType: 'arraybuffer',
                    proxy: false
                }
            );

            const base64Image = Buffer.from(response.data).toString('base64');
            return `data:image/png;base64,${base64Image}`;
        } catch (err: any) {
            console.error('Stability Remove BG Error:', err.response?.data || err.message);
            throw err;
        }
    }

    // =========================
    // REPLACE BACKGROUND (V2BETA)
    // =========================
    async replaceBackground(imageBase64: any, prompt: any) {
        try {
            if (!this.apiKey) {
                throw new Error('Stability API Key is missing');
            }

            console.log(`[StabilityProvider] Replacing background with: "${prompt}"`);

            const base64Data = imageBase64.split(',')[1] || imageBase64;
            const imageBuffer = Buffer.from(base64Data, 'base64');

            const formData = new FormData();
            formData.append('image', imageBuffer, { filename: 'image.png' });
            formData.append('prompt', prompt);
            formData.append('output_format', 'png');

            const response = await axios.post(
                'https://api.stability.ai/v2beta/stable-image/edit/replace-background',
                formData,
                {
                    headers: {
                        Authorization: `Bearer ${this.apiKey}`,
                        Accept: 'image/*',
                        ...formData.getHeaders()
                    },
                    responseType: 'arraybuffer',
                    proxy: false
                }
            );

            const base64Image = Buffer.from(response.data).toString('base64');
            return `data:image/png;base64,${base64Image}`;
        } catch (err: any) {
            console.error('Stability Replace BG Error:', err.response?.data?.toString() || err.message);
            throw err;
        }
    }

    // =========================
    // UPSCALE IMAGE (V2BETA)
    // =========================
    async upscaleImage(imageBase64: any) {
        try {
            if (!this.apiKey) {
                throw new Error('Stability API Key is missing');
            }

            console.log('[StabilityProvider] Upscaling image...');

            const base64Data = imageBase64.split(',')[1] || imageBase64;
            const imageBuffer = Buffer.from(base64Data, 'base64');

            const formData = new FormData();
            formData.append('image', imageBuffer, { filename: 'image.png' });
            formData.append('output_format', 'png');

            const response = await axios.post(
                'https://api.stability.ai/v2beta/stable-image/upscale/conservative',
                formData,
                {
                    headers: {
                        Authorization: `Bearer ${this.apiKey}`,
                        Accept: 'image/*',
                        ...formData.getHeaders()
                    },
                    responseType: 'arraybuffer',
                    proxy: false
                }
            );

            const base64Image = Buffer.from(response.data).toString('base64');
            return `data:image/png;base64,${base64Image}`;
        } catch (err: any) {
            console.error('Stability Upscale Error:', err.response?.data || err.message);
            throw err;
        }
    }



    // =========================
    // OUTPAINT / EXPAND (V2BETA)
    // =========================
    async outpaint(imageBase64: any, prompt: any, options: Record<string, any> = {}) {
        try {
            if (!this.apiKey) {
                throw new Error('Stability API Key is missing');
            }

            console.log('[StabilityProvider] Outpainting image...');

            const imageBase64Data = imageBase64.split(',')[1] || imageBase64;
            const imageBuffer = Buffer.from(imageBase64Data, 'base64');

            const formData = new FormData();
            formData.append('image', imageBuffer, { filename: 'image.png' });
            formData.append('prompt', prompt);
            formData.append('output_format', 'png');

            // Default expansion (e.g., 256px on all sides or based on options)
            formData.append('left', options.left || 0);
            formData.append('right', options.right || 0);
            formData.append('top', options.top || 0);
            formData.append('bottom', options.bottom || 0);

            if (options.seed !== undefined) {
                formData.append('seed', options.seed);
            }

            const response = await axios.post(
                'https://api.stability.ai/v2beta/stable-image/edit/outpaint',
                formData,
                {
                    headers: {
                        Authorization: `Bearer ${this.apiKey}`,
                        Accept: 'image/*',
                        ...formData.getHeaders()
                    },
                    responseType: 'arraybuffer',
                    proxy: false
                }
            );

            const base64Image = Buffer.from(response.data).toString('base64');
            return `data:image/png;base64,${base64Image}`;
        } catch (err: any) {
            console.error('Stability Outpaint Error:', err.response?.data?.toString() || err.message);
            throw err;
        }
    }

    // =========================
    // INPAINT / GEN FILL (V2BETA)
    // =========================
    async inpaint(imageBase64: any, maskBase64: any, prompt: any, options: Record<string, any> = {}) {
        try {
            if (!this.apiKey) {
                throw new Error('Stability API Key is missing');
            }

            console.log('[StabilityProvider] Inpainting image...');

            const imageBase64Data = imageBase64.split(',')[1] || imageBase64;
            const imageBuffer = Buffer.from(imageBase64Data, 'base64');

            const maskBase64Data = maskBase64.split(',')[1] || maskBase64;
            const maskBuffer = Buffer.from(maskBase64Data, 'base64');

            const formData = new FormData();
            formData.append('image', imageBuffer, { filename: 'image.png' });
            formData.append('mask', maskBuffer, { filename: 'mask.png' });
            formData.append('prompt', prompt);
            formData.append('output_format', 'png');

            if (options.seed !== undefined) {
                formData.append('seed', options.seed);
            }
            
            if (options.grow_mask !== undefined) {
                formData.append('grow_mask', options.grow_mask);
            }

            const response = await axios.post(
                'https://api.stability.ai/v2beta/stable-image/edit/inpaint',
                formData,
                {
                    headers: {
                        Authorization: `Bearer ${this.apiKey}`,
                        Accept: 'image/*',
                        ...formData.getHeaders()
                    },
                    responseType: 'arraybuffer',
                    proxy: false
                }
            );

            const base64Image = Buffer.from(response.data).toString('base64');
            return `data:image/png;base64,${base64Image}`;
        } catch (err: any) {
            console.error('Stability Inpaint Error:', err.response?.data?.toString() || err.message);
            throw err;
        }
    }

    // =========================
    // SEARCH AND REPLACE (V2BETA)
    // =========================
    async searchAndReplace(imageBase64: any, searchPrompt: any, replacePrompt: any, options: Record<string, any> = {}) {
        try {
            if (!this.apiKey) {
                throw new Error('Stability API Key is missing');
            }

            console.log(`[StabilityProvider] Search and replace: "${searchPrompt}" -> "${replacePrompt}"`);

            const imageBase64Data = imageBase64.split(',')[1] || imageBase64;
            const imageBuffer = Buffer.from(imageBase64Data, 'base64');

            const formData = new FormData();
            formData.append('image', imageBuffer, { filename: 'image.png' });
            formData.append('search_prompt', searchPrompt);
            formData.append('prompt', replacePrompt);
            formData.append('output_format', 'png');

            if (options.seed !== undefined) {
                formData.append('seed', options.seed);
            }

            const response = await axios.post(
                'https://api.stability.ai/v2beta/stable-image/edit/search-and-replace',
                formData,
                {
                    headers: {
                        Authorization: `Bearer ${this.apiKey}`,
                        Accept: 'image/*',
                        ...formData.getHeaders()
                    },
                    responseType: 'arraybuffer',
                    proxy: false
                }
            );

            const base64Image = Buffer.from(response.data).toString('base64');
            return `data:image/png;base64,${base64Image}`;
        } catch (err: any) {
            console.error('Stability Search & Replace Error:', err.response?.data?.toString() || err.message);
            throw err;
        }
    }
}
