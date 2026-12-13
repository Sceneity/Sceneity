import axios from 'axios';
import BaseProvider from './baseprovider.js';
import dotenv from 'dotenv';
dotenv.config();

export default class ReplicateProvider extends BaseProvider {
  apiKey: any;
  baseUrl: any;
    constructor() {
        super('Replicate');
        this.apiKey = process.env.REPLICATE_API_TOKEN || '';
        this.baseUrl = 'https://api.replicate.com/v1/predictions';
    }

    /**
     * Run a model prediction
     * @param {string} version Model version hash
     * @param {Object} input Model inputs
     */
    async predict(version: any, input: any) {
        try {
            console.log(`[ReplicateProvider] Starting prediction for version: ${version}`);

            if (!this.apiKey) {
                throw new Error('Replicate API token is not configured');
            }

            const response = await axios.post(this.baseUrl, {
                version: version,
                input: input
            }, {
                headers: {
                    'Authorization': `Token ${this.apiKey}`,
                    'Content-Type': 'application/json'
                }
            });

            return response.data;
        } catch (err: any) {
            console.error('Replicate Provider Error:', err.response?.data || err.message);
            throw new Error(`Replicate Error: ${err.response?.data?.detail || err.message}`);
        }
    }

    /**
     * Get prediction status
     */
    async getPrediction(id: any) {
        try {
            const response = await axios.get(`${this.baseUrl}/${id}`, {
                headers: { 'Authorization': `Token ${this.apiKey}` }
            });
            return response.data;
        } catch (err) {
            throw err;
        }
    }

    // Specialized model shortcuts
    static MODELS = {
        REMOVE_BG: 'b75f37ad983414a240409747cc0332467d3466b14bb61673275b261e049154a6', // RMBG
        FACE_RESTORE: '9283608cc6b7c96b71ff5744a5957d441073f7919821443606990e729144072b', // GFPGAN
        SEGMENT: 'sam-version-hash', // Placeholder
        UPSCALE: 'fbfb182b5251aed7f79728283930193188b44d033a14e5a31da2d93bb0767e74', // Real-ESRGAN or SUPIR
    };

    /**
     * Upscale an image using Real-ESRGAN
     * @param {string} imageBase64 Data URL of the image
     * @param {number} scale Upscaling factor
     */
    async upscaleImage(imageBase64: any, scale = 2) {
        console.log(`[ReplicateProvider] Starting Upscale using Real-ESRGAN (scale: ${scale})`);
        
        try {
            const prediction = await this.predict(ReplicateProvider.MODELS.UPSCALE, {
                image: imageBase64,
                scale: Number(scale) || 2,
                face_enhance: true
            });
            
            let currentPrediction = prediction;
            while (
                currentPrediction.status !== 'succeeded' && 
                currentPrediction.status !== 'failed' && 
                currentPrediction.status !== 'canceled'
            ) {
                await new Promise(resolve => setTimeout(resolve, 2000));
                currentPrediction = await this.getPrediction(currentPrediction.id);
                console.log(`[ReplicateProvider] Upscale status: ${currentPrediction.status}`);
            }
            
            if (currentPrediction.status === 'succeeded') {
                return currentPrediction.output;
            } else {
                throw new Error(`Replicate Upscale failed: ${currentPrediction.error || currentPrediction.status}`);
            }
        } catch (err) {
            console.error('[ReplicateProvider] Upscale error:', err);
            throw err;
        }
    }
}
