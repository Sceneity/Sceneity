import { GoogleGenAI } from '@google/genai';
import BaseProvider from './baseprovider.js';
import dotenv from 'dotenv';
dotenv.config();

export default class GeminiProvider extends BaseProvider {
  ai: any;
    constructor() {
        super('Gemini');
        // The new SDK automatically picks up GEMINI_API_KEY if not provided,
        // but we can pass it explicitly for clarity.
        this.ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || '' });
    }
    
    async generateChatResponse(prompt: any, options: Record<string, any> = {}, images: any[] = [], history: any[] = []) {
        return this.generateCompletion(prompt, options, images, history);
    }

    async callAI(prompt: any, options: Record<string, any> = {}, images: any[] = [], history: any[] = []) {
        return this.generateCompletion(prompt, options, images, history);
    }

    async generateCompletion(prompt: any, options: Record<string, any> = {}, images: any[] = [], history: any[] = []) {
        try {
            let modelName = options.model || 'gemini-2.5-flash-lite';
            if (modelName === 'gemini' || modelName === 'gemini-flash' || modelName === 'gemini-flash-lite' || modelName === 'gemini-3-flash-preview') {
                modelName = 'gemini-2.5-flash-lite';
            }
            
            console.log(`[GeminiProvider] Generating completion with model: ${modelName} | Images: ${images.length} | History: ${history.length}`);
            
            let contents: any[] = [];
            
            // Add history
            if (history && history.length > 0) {
                history.forEach(msg => {
                    contents.push({
                        role: msg.role === 'assistant' ? 'model' : 'user',
                        parts: [{ text: msg.content }]
                    });
                });
            }
            
            // Build the contents array for the new SDK
            const safePrompt = prompt ? prompt : (images && images.length > 0 ? "What is in this image?" : "Hello");
            let parts: any[] = [{ text: safePrompt }];
            
            if (images && images.length > 0) {
                images.forEach(img => {
                    if (img.data && img.mimeType) {
                        parts.push({
                            inlineData: {
                                data: img.data,
                                mimeType: img.mimeType
                            }
                        });
                    }
                });
            }
            
            contents.push({ role: 'user', parts });

            const result = await this.ai.models.generateContent({
                model: modelName,
                contents: contents
            });
            
            const text = result.text;

            if (text) {
                return text;
            }
            
            return "No response generated.";
        } catch (err) {
            console.error('Gemini Provider Error:', err);
            throw err;
        }
    }

    async generateImage(prompt: any, options: Record<string, any> = {}) {
        try {
            const modelName = options.model || 'gemini-3.1-flash-image-preview';
            console.log(`[GeminiProvider] Generating image with model: ${modelName}`);

            // In the new SDK, image generation (Imagen) is also through generateContent
            // but with a specific model and typically returns inlineData.
            const result = await this.ai.models.generateContent({
                model: modelName,
                contents: [{ role: 'user', parts: [{ text: prompt }] }]
            });

            // The result.text property might be empty for image models, 
            // we need to check the parts for inlineData.
            // Note: The new SDK structure might return result.response.candidates...
            const response = result.response;
            if (response && response.candidates && response.candidates[0].content.parts) {
                for (const part of response.candidates[0].content.parts) {
                    if (part.inlineData) {
                        const imageData = part.inlineData.data;
                        const mimeType = part.inlineData.mimeType || 'image/png';
                        return `data:${mimeType};base64,${imageData}`;
                    }
                }
            }

            throw new Error('No image data found in response');
        } catch (err: any) {
            console.error('Gemini Image Error:', err);
            return `❌ **Gemini Image Error**\n\n${err.message || 'Error generating image from Gemini.'}`;
        }
    }
}
