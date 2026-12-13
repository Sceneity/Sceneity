import BaseProvider from './baseprovider.js';
import axios from 'axios';
import dotenv from 'dotenv';

dotenv.config();

export default class CartesiaProvider extends BaseProvider {
  apiKey: any;
  baseUrl: any;
  version: any;
    constructor() {
        super('Cartesia');
        this.apiKey = process.env.CARTESIA_API_KEY || '';
        this.baseUrl = process.env.CARTESIA_API_BASE_URL || 'https://api.cartesia.ai';
        this.version = process.env.CARTESIA_VERSION || '2024-06-10';
    }

    getHeaders() {
        return {
            'X-API-Key': this.apiKey,
            'Cartesia-Version': this.version,
            'Content-Type': 'application/json'
        };
    }

    /**
     * Generate Ultra-low Latency Natural Speech using Cartesia Sonic
     * @param {string} text 
     * @param {string} voiceId 
     * @param {Object} options 
     */
    async generateSpeech(text: any, voiceId = 'a0e99841-438c-4a64-b679-ae501e7d6091', options: Record<string, any> = {}) {
        if (!this.apiKey) {
            console.warn('[CartesiaProvider] API Key missing, returning simulated speech buffer');
            return Buffer.alloc(1024);
        }

        const modelId = options.modelId || 'sonic-english';
        const encoding = options.encoding || 'mp3';

        try {
            console.log(`[CartesiaProvider] Synthesizing speech with Sonic (${modelId})...`);

            const payload = {
                model_id: modelId,
                transcript: text,
                voice: {
                    mode: 'id',
                    id: voiceId || 'a0e99841-438c-4a64-b679-ae501e7d6091'
                },
                output_format: {
                    container: encoding === 'wav' ? 'wav' : 'mp3',
                    sample_rate: 44100,
                    encoding: encoding === 'wav' ? 'pcm_s16le' : undefined,
                    bit_rate: encoding === 'mp3' ? 128000 : undefined
                }
            };

            const response = await axios.post(`${this.baseUrl}/tts/bytes`, payload, {
                headers: this.getHeaders(),
                responseType: 'arraybuffer',
                timeout: 30000
            });

            return response.data;
        } catch (err: any) {
            console.error('[CartesiaProvider] Sonic speech error:', err.response?.data || err.message);
            throw new Error(`Cartesia Sonic Error: ${err.message}`);
        }
    }

    /**
     * List available Cartesia voices
     */
    async listVoices() {
        if (!this.apiKey) return [];
        const res = await axios.get(`${this.baseUrl}/voices`, {
            headers: this.getHeaders(),
            timeout: 15000
        });
        return res.data;
    }
}
