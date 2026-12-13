import { callAI } from '../providers/router.js';

/**
 * AI Service - Utility functions for high-level AI operations
 * Wraps the provider router for easier consumption in modules
 */

export const generateChatResponse = async (messages: any, options: Record<string, any> = {}) => {
    try {
        // Conver messages array to a single prompt string if needed, 
        // or pass as is if the provider supports it.
        // Most providers in this system expect a prompt string.
        const prompt = Array.isArray(messages) 
            ? messages.map(m => `${m.role.toUpperCase()}: ${m.content}`).join('\n')
            : messages;

        const response = await callAI(options.model || 'gemini', prompt);
        
        // Return in a format compatible with what videoController expects
        return {
            content: typeof response === 'string' ? response : JSON.stringify(response)
        };
    } catch (error) {
        console.error('generateChatResponse error:', error);
        throw error;
    }
};

export default {
    generateChatResponse
};
