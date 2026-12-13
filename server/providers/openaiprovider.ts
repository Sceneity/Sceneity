import OpenAI from 'openai';
import BaseProvider from './baseprovider.js';
import dotenv from 'dotenv';
dotenv.config();

export default class OpenAIProvider extends BaseProvider {
  client: any;
    constructor() {
        super('OpenAI');
        this.client = new OpenAI({
            apiKey: process.env.OPENAI_API_KEY || '',
        });
    }

    async generateCompletion(prompt: any, options: Record<string, any> = {}, images: any[] = [], history: any[] = []) {
        try {
            const modelName = options.model || 'gpt-4o';
            console.log(`[OpenAIProvider] Generating completion with model: ${modelName} | History: ${history.length}`);
            
            const messages: any[] = [];
            
            if (history && history.length > 0) {
                history.forEach(msg => {
                    messages.push({
                        role: msg.role === 'assistant' ? 'assistant' : 'user',
                        content: msg.content
                    });
                });
            }

            messages.push({
                role: 'user',
                content: [
                    { type: 'text', text: prompt },
                ]
            });

            // Add images if provided
            if (images && images.length > 0) {
                for (const img of images) {
                    messages[messages.length - 1].content.push({
                        type: 'image_url',
                        image_url: {
                            url: img.startsWith('data:') ? img : `data:image/jpeg;base64,${img}`
                        }
                    });
                }
            }

            const response = await this.client.chat.completions.create({
                model: modelName,
                messages: messages,
                temperature: options.temperature || 0.7,
            });

            return response.choices[0].message.content;
        } catch (err: any) {
            console.error('OpenAI Provider Error:', err);
            return `❌ **OpenAI Error**\n\n${err.message || 'Error generating response from OpenAI.'}`;
        }
    }

    async generateImage(prompt: any, options: Record<string, any> = {}) {
        try {
            const apiKey = process.env.OPENAI_API_KEY || '';
            if (!apiKey) {
                throw new Error('OPENAI_API_KEY is not configured on the server');
            }

            const model = options.model && (options.model === 'dall-e-2' || options.model === 'dall-e-3')
                ? options.model
                : 'dall-e-3';

            const width = options.width || 1024;
            const height = options.height || 1024;

            let size = '1024x1024';
            if (model === 'dall-e-3') {
                if (height > width * 1.2) {
                    size = '1024x1792';
                } else if (width > height * 1.2) {
                    size = '1792x1024';
                }
            } else if (model === 'dall-e-2') {
                if (width <= 256 && height <= 256) size = '256x256';
                else if (width <= 512 && height <= 512) size = '512x512';
                else size = '1024x1024';
            }

            const quality = (options.quality === 'hd' || options.quality === '4k' || options.quality === '2k')
                ? 'hd'
                : 'standard';

            const style = options.style_preset === 'vivid' ? 'vivid' : 'natural';

            console.log(`[OpenAIProvider] Generating image with model: ${model}, size: ${size}, quality: ${quality}, style: ${style}`);

            const response = await this.client.images.generate({
                model: model,
                prompt: prompt,
                n: 1,
                size: size,
                quality: model === 'dall-e-3' ? quality : undefined,
                style: model === 'dall-e-3' ? style : undefined,
                response_format: 'url',
            });

            if (response.data && response.data.length > 0 && response.data[0].url) {
                return response.data[0].url;
            }

            if (response.data && response.data.length > 0 && response.data[0].b64_json) {
                return `data:image/png;base64,${response.data[0].b64_json}`;
            }

            throw new Error('No image returned from OpenAI API');
        } catch (err: any) {
            console.error('OpenAI Image Provider Error:', err);
            throw new Error(`OpenAI Image Error: ${err.message || 'Failed to generate image'}`);
        }
    }

    async generateVoice(text: any, options: Record<string, any> = {}) {
        try {
            const voice = options.voice || 'alloy';
            const model = options.model || 'tts-1';
            console.log(`[OpenAIProvider] Generating speech with model: ${model}, voice: ${voice}`);
            
            const response = await this.client.audio.speech.create({
                model: model,
                voice: voice,
                input: text,
                response_format: 'mp3'
            });

            const buffer = Buffer.from(await response.arrayBuffer());
            return buffer;
        } catch (err: any) {
            console.error('OpenAI TTS Provider Error:', err);
            throw new Error(`OpenAI TTS Error: ${err.message || 'Failed to generate speech'}`);
        }
    }

    async listVoices(options: Record<string, any> = {}) {
        // OpenAI TTS has a fixed set of voices
        return [
            { id: 'alloy', name: 'Alloy', category: 'OpenAI', description: 'Versatile and balanced voice.' },
            { id: 'echo', name: 'Echo', category: 'OpenAI', description: 'Warm and natural, great for narration.' },
            { id: 'fable', name: 'Fable', category: 'OpenAI', description: 'Expressive and animated, perfect for stories.' },
            { id: 'onyx', name: 'Onyx', category: 'OpenAI', description: 'Deep and authoritative, ideal for news.' },
            { id: 'nova', name: 'Nova', category: 'OpenAI', description: 'Energetic and upbeat, good for ads.' },
            { id: 'shimmer', name: 'Shimmer', category: 'OpenAI', description: 'Clear and bright, great for presentations.' }
        ];
    }
}
