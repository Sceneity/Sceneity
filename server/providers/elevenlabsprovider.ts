import BaseProvider from './baseprovider.js';
import axios from 'axios';
import dotenv from 'dotenv';

dotenv.config();

export default class ElevenLabsProvider extends BaseProvider {
  apiKey: any;
  baseUrl: any;
    constructor() {
        super('ElevenLabs');
        this.apiKey = process.env.ELEVENLABS_API_KEY;
        this.baseUrl = 'https://api.elevenlabs.io/v1';
    }

    async generateVoice(text: any, options: Record<string, any> = {}) {
        if (!this.apiKey) throw new Error('ElevenLabs API Key not configured');

        const voiceId = options.voiceId || '21m00Tcm4TlvDq8ikWAM'; // Default Rachel voice
        const response = await axios.post(
            `${this.baseUrl}/text-to-speech/${voiceId}`,
            {
                text,
                model_id: options.modelId || 'eleven_monolingual_v1',
                voice_settings: options.voice_settings || {
                    stability: 0.5,
                    similarity_boost: 0.5
                }
            },
            {
                headers: {
                    'xi-api-key': this.apiKey,
                    'Content-Type': 'application/json'
                },
                params: {
                    output_format: options.outputFormat || 'mp3_44100_128'
                },
                responseType: 'arraybuffer'
            }
        );

        return response.data; // Return audio buffer
    }

    async generateSpeech(text: any, voiceId: any, options: Record<string, any> = {}) {
        return this.generateVoice(text, { ...options, voiceId: voiceId || options?.voiceId });
    }

    async generateMusic(prompt: any, options: Record<string, any> = {}): Promise<any> {
        if (!this.apiKey) throw new Error('ElevenLabs API Key not configured');

        const response = await axios.post(
            `${this.baseUrl}/music`,
            {
                prompt,
                model_id: options.modelId || 'music_v1',
                music_length_ms: options.musicLengthMs || 30000,
                force_instrumental: Boolean(options.forceInstrumental),
                sign_with_c2pa: false
            },
            {
                headers: {
                    'xi-api-key': this.apiKey,
                    'Content-Type': 'application/json'
                },
                params: {
                    output_format: options.outputFormat || 'mp3_44100_128'
                },
                responseType: 'arraybuffer',
                timeout: options.timeout || 180000
            }
        );

        return {
            audio: response.data,
            songId: response.headers?.['song-id'] || null
        };
    }

    async generateSoundEffect(text: any, options: Record<string, any> = {}) {
        if (!this.apiKey) throw new Error('ElevenLabs API Key not configured');

        const requestBody: Record<string, any> = {
            text,
            loop: Boolean(options.loop),
            prompt_influence: options.promptInfluence ?? 0.3,
            model_id: options.modelId || 'eleven_text_to_sound_v2'
        };

        if (options.durationSeconds) {
            requestBody.duration_seconds = Number(options.durationSeconds);
        }

        const response = await axios.post(
            `${this.baseUrl}/sound-generation`,
            requestBody,
            {
                headers: {
                    'xi-api-key': this.apiKey,
                    'Content-Type': 'application/json'
                },
                params: {
                    output_format: options.outputFormat || 'mp3_44100_128'
                },
                responseType: 'arraybuffer',
                timeout: options.timeout || 120000
            }
        );

        return response.data;
    }

    async listVoices(options: Record<string, any> = {}) {
        if (!this.apiKey) throw new Error('ElevenLabs API Key not configured');

        const response = await axios.get('https://api.elevenlabs.io/v2/voices', {
            headers: {
                'xi-api-key': this.apiKey
            },
            params: {
                page_size: options.pageSize || 40,
                search: options.search || undefined
            },
            timeout: options.timeout || 30000
        });

        return response.data;
    }

    async cloneVoice(name: any, sampleBuffers: any[] = [], description = '') {
        if (!this.apiKey) throw new Error('ElevenLabs API Key not configured');
        const FormData = (await import('form-data')).default;
        const form = new FormData();
        form.append('name', name);
        if (description) form.append('description', description);

        sampleBuffers.forEach((buf, idx) => {
            form.append('files', buf, { filename: `sample-${idx}.mp3`, contentType: 'audio/mpeg' });
        });

        const response = await axios.post(`${this.baseUrl}/voices/add`, form, {
            headers: {
                'xi-api-key': this.apiKey,
                ...form.getHeaders()
            }
        });

        return response.data; // { voice_id: "..." }
    }

    async speechToSpeech(voiceId: any, audioBuffer: any, options: Record<string, any> = {}) {
        if (!this.apiKey) throw new Error('ElevenLabs API Key not configured');
        const FormData = (await import('form-data')).default;
        const form = new FormData();
        form.append('audio', audioBuffer, { filename: 'input.mp3', contentType: 'audio/mpeg' });

        if (options.modelId) form.append('model_id', options.modelId);
        if (options.voice_settings) form.append('voice_settings', JSON.stringify(options.voice_settings));

        const targetVoiceId = voiceId || '21m00Tcm4TlvDq8ikWAM';
        const response = await axios.post(`${this.baseUrl}/speech-to-speech/${targetVoiceId}`, form, {
            headers: {
                'xi-api-key': this.apiKey,
                ...form.getHeaders()
            },
            params: {
                output_format: options.outputFormat || 'mp3_44100_128'
            },
            responseType: 'arraybuffer',
            timeout: options.timeout || 120000
        });

        return response.data;
    }

    async voiceDesign(options: Record<string, any> = {}) {
        if (!this.apiKey) throw new Error('ElevenLabs API Key not configured');
        const { gender = 'female', age = 'young', accent = 'american', accent_strength = 1.0, text = 'Testing my new voice.' } = options;

        const response = await axios.post(`${this.baseUrl}/voice-generation/generate-voice`, {
            gender,
            accent,
            age,
            accent_strength: Number(accent_strength) || 1.0,
            text
        }, {
            headers: {
                'xi-api-key': this.apiKey,
                'Content-Type': 'application/json'
            },
            responseType: 'arraybuffer',
            timeout: options.timeout || 60000
        });

        const generatedVoiceId = response.headers?.['generated_voice_id'] || response.headers?.['generated-voice-id'] || null;

        return {
            audio: response.data,
            generatedVoiceId
        };
    }

    async isolateAudio(audioBuffer: any) {
        if (!this.apiKey) throw new Error('ElevenLabs API Key not configured');
        const FormData = (await import('form-data')).default;
        const form = new FormData();
        form.append('audio', audioBuffer, { filename: 'audio.mp3', contentType: 'audio/mpeg' });

        const response = await axios.post(`${this.baseUrl}/audio-isolation`, form, {
            headers: {
                'xi-api-key': this.apiKey,
                ...form.getHeaders()
            },
            responseType: 'arraybuffer',
            timeout: 120000
        });

        return response.data;
    }

    async generateCompletion(prompt: any, options: Record<string, any> = {}) {
        return "ElevenLabs is a voice provider. Use generateVoice instead.";
    }
}





