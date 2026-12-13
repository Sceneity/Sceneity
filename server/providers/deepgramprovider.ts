import BaseProvider from './baseprovider.js';
import axios from 'axios';
import dotenv from 'dotenv';

dotenv.config();

export default class DeepgramProvider extends BaseProvider {
  apiKey: any;
  baseUrl: any;
    constructor() {
        super('Deepgram');
        this.apiKey = process.env.DEEPGRAM_API_KEY || '';
        this.baseUrl = process.env.DEEPGRAM_API_BASE_URL || 'https://api.deepgram.com/v1';
    }

    getHeaders(contentType = 'application/json') {
        return {
            'Authorization': `Token ${this.apiKey}`,
            'Content-Type': contentType
        };
    }

    /**
     * Speech-to-Text (STT) using Deepgram Nova-3 / Nova-2
     * @param {string|Buffer} audioUrlOrBuffer Audio URL or binary buffer
     * @param {Object} options Language, diarization, smart_format, etc.
     */
    async transcribeAudio(audioUrlOrBuffer: any, options: Record<string, any> = {}) {
        if (!this.apiKey) {
            console.warn('[DeepgramProvider] API Key missing, returning simulated transcription');
            return {
                transcript: 'Simulated transcript: Deepgram Nova-3 speech-to-text.',
                words: [],
                confidence: 0.98
            };
        }

        const model = options.model || 'nova-3';
        const language = options.language || 'en';
        const smartFormat = options.smart_format ?? true;
        const diarize = Boolean(options.diarize);

        try {
            console.log(`[DeepgramProvider] Transcribing audio with Deepgram ${model}...`);

            let res;
            const params = new URLSearchParams({
                model,
                language,
                smart_format: String(smartFormat),
                diarize: String(diarize),
                punctuate: 'true'
            });

            if (typeof audioUrlOrBuffer === 'string' && (audioUrlOrBuffer.startsWith('http://') || audioUrlOrBuffer.startsWith('https://'))) {
                res = await axios.post(
                    `${this.baseUrl}/listen?${params.toString()}`,
                    { url: audioUrlOrBuffer },
                    { headers: this.getHeaders('application/json'), timeout: 60000 }
                );
            } else {
                const buffer = Buffer.isBuffer(audioUrlOrBuffer) ? audioUrlOrBuffer : Buffer.from(audioUrlOrBuffer);
                res = await axios.post(
                    `${this.baseUrl}/listen?${params.toString()}`,
                    buffer,
                    { headers: this.getHeaders('audio/wav'), timeout: 60000 }
                );
            }

            const channel = res.data?.results?.channels?.[0];
            const alternative = channel?.alternatives?.[0];

            return {
                transcript: alternative?.transcript || '',
                confidence: alternative?.confidence || 0,
                words: alternative?.words || [],
                paragraphs: alternative?.paragraphs || null
            };
        } catch (err: any) {
            console.error('[DeepgramProvider] Transcription error:', err.response?.data || err.message);
            throw new Error(`Deepgram Transcription Error: ${err.response?.data?.err_msg || err.message}`);
        }
    }

    /**
     * Text-to-Speech (TTS) using Deepgram Aura-2 / Aura
     * @param {string} text Text to speak
     * @param {Object} options Voice model (e.g. aura-asteria-en, aura-luna-en, aura-orion-en)
     */
    async generateSpeech(text: any, voiceId = 'aura-asteria-en', options: Record<string, any> = {}) {
        if (!this.apiKey) throw new Error('Deepgram API Key not configured');

        const model = voiceId || options.model || 'aura-asteria-en';

        try {
            console.log(`[DeepgramProvider] Generating speech with Deepgram Aura model: ${model}...`);

            const response = await axios.post(
                `${this.baseUrl}/speak?model=${encodeURIComponent(model)}`,
                { text },
                {
                    headers: this.getHeaders('application/json'),
                    responseType: 'arraybuffer',
                    timeout: 45000
                }
            );

            return response.data; // Return audio buffer
        } catch (err: any) {
            console.error('[DeepgramProvider] TTS error:', err.response?.data || err.message);
            throw new Error(`Deepgram TTS Error: ${err.message}`);
        }
    }
}
