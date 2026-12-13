import OpenAI from 'openai';
import BaseProvider from './baseprovider.js';
import dotenv from 'dotenv';
dotenv.config();

export default class DeepSeekProvider extends BaseProvider {
  client: any;
    constructor() {
        super('DeepSeek');
        this.client = new OpenAI({
            apiKey: process.env.DEEPSEEK_API_KEY || '',
            baseURL: 'https://api.deepseek.com',
        });
    }

    async generateCompletion(prompt: any, options: Record<string, any> = {}, images: any[] = [], history: any[] = []) {
        try {
            const modelName = options.model || 'deepseek-v4-flash';
            console.log(`[DeepSeekProvider] Generating completion with model: ${modelName} | History: ${history.length}`);
            
            if (images && images.length > 0) {
                console.warn('[DeepSeekProvider] Images provided but not supported. Ignoring images.');
            }

            const messages: any[] = [];
            
            if (history && history.length > 0) {
                history.forEach(msg => {
                    messages.push({
                        role: msg.role === 'assistant' ? 'assistant' : 'user',
                        content: msg.content
                    });
                });
            }

            messages.push({ role: 'user', content: prompt });

            const response = await this.client.chat.completions.create({
                model: modelName,
                messages: messages,
                thinking: { type: 'enabled' },
                reasoning_effort: 'high',
                temperature: options.temperature || 0.7,
            });

            return response.choices[0].message.content;
        } catch (err) {
            console.error('DeepSeek Provider Error:', err);
            throw err;
        }
    }
}
