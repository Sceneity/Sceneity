import BaseProvider from './baseprovider.js';
import axios from 'axios';
import dotenv from 'dotenv';

dotenv.config();

export default class MinimaxProvider extends BaseProvider {
  apiKey: any;
  baseUrl: any;
    constructor() {
        super('Minimax');
        this.apiKey = process.env.MINIMAX_API_KEY || process.env.MINIMAX_GROUP_ID;
        this.baseUrl = 'https://api.minimaxi.com/v1';
    }

    getHeaders() {
        return {
            'Authorization': `Bearer ${this.apiKey}`,
            'Content-Type': 'application/json'
        };
    }

    async pollTask(taskId: any, options: Record<string, any> = {}) {
        const intervalMs = Number(options.pollIntervalMs) || 5000;
        const maxAttempts = Number(options.maxPollAttempts) || 120; // 10 minutes total

        for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
            try {
                const response = await axios.get(`${this.baseUrl}/query/video_generation?task_id=${taskId}`, {
                    headers: this.getHeaders()
                });
                
                const status = response.data?.status;
                if (status === 'Success') {
                    const fileId = response.data.file_id;
                    if (!fileId) throw new Error('Task succeeded but no file_id returned');
                    
                    // Retrieve file URL
                    const fileResponse = await axios.get(`${this.baseUrl}/files/retrieve?file_id=${fileId}`, {
                        headers: this.getHeaders()
                    });
                    
                    const downloadUrl = fileResponse.data?.file?.download_url;
                    if (!downloadUrl) throw new Error('File retrieve succeeded but no download_url returned');
                    
                    return downloadUrl;
                } else if (status === 'Fail' || status === 'Failed') {
                    throw new Error(`Minimax task failed: ${JSON.stringify(response.data)}`);
                }
                
                // Wait before next poll
                await new Promise(resolve => setTimeout(resolve, intervalMs));
            } catch (err: any) {
                if (err.message.includes('Minimax task failed')) throw err;
                console.warn('[MinimaxProvider] Poll error:', err.message);
                await new Promise(resolve => setTimeout(resolve, intervalMs));
            }
        }
        throw new Error('Minimax video generation timed out.');
    }

    async generateVideo(prompt: any, options: Record<string, any> = {}) {
        if (!this.apiKey) throw new Error('Minimax API Key not configured');

        console.log(`[MinimaxProvider] Generating video with prompt: ${prompt}`);
        
        try {
            const payload = {
                model: 'video-01',
                prompt: prompt,
                prompt_optimizer: true
            };

            const response = await axios.post(`${this.baseUrl}/video_generation`, payload, {
                headers: this.getHeaders()
            });

            const taskId = response.data?.task_id;
            if (!taskId) {
                throw new Error(`Failed to get task_id from Minimax API. Response: ${JSON.stringify(response.data)}`);
            }

            const videoUrl = await this.pollTask(taskId, options);

            return {
                success: true,
                provider: 'minimax',
                status: 'completed',
                jobId: taskId,
                url: videoUrl,
                message: `Video generation completed`
            };
        } catch (err: any) {
            console.error('[MinimaxProvider] Generation error:', err.response?.data || err.message);
            throw new Error(`Minimax Error: ${err.response?.data?.base_resp?.status_msg || err.message}`);
        }
    }

    async generateCompletion(prompt: any, options: Record<string, any> = {}) {
        return `Minimax is a video provider. Use generateVideo instead. Prompt: ${prompt}`;
    }
}
