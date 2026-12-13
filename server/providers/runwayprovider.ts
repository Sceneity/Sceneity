import BaseProvider from './baseprovider.js';
import axios from 'axios';
import dotenv from 'dotenv';

dotenv.config();

export default class RunwayProvider extends BaseProvider {
  apiKey: any;
  baseUrl: any;
  apiVersion: any;
    constructor() {
        super('Runway');
        this.apiKey = process.env.RUNWAY_API_KEY || '';
        this.baseUrl = process.env.RUNWAY_API_BASE_URL || 'https://api.dev.runwayml.com/v1';
        this.apiVersion = process.env.RUNWAY_API_VERSION || '2024-11-06';
    }

    async generateVideo(prompt: any, options: Record<string, any> = {}) {
        if (!this.apiKey) {
            console.warn('[RunwayProvider] API Key missing, returning simulated response');
            return this.simulateVideo(prompt);
        }

        const model = this.resolveModel(options.model);
        const ratio = this.resolveRatio(options);
        const duration = this.resolveDuration(options.duration);

        try {
            console.log(`[RunwayProvider] Creating ${model} video task: "${prompt}"`);

            const createResponse = await axios.post(
                `${this.baseUrl}/image_to_video`,
                {
                    model,
                    promptText: prompt,
                    ratio,
                    duration,
                },
                { headers: this.headers() }
            );

            const taskId = createResponse.data?.id;
            if (!taskId) {
                throw new Error('No task ID returned from Runway API');
            }

            const task = await this.pollTask(taskId, options);
            const videoUrl = Array.isArray(task.output) ? task.output[0] : task.output;

            if (!videoUrl) {
                throw new Error('Runway task completed without an output video URL');
            }

            return {
                success: true,
                provider: 'runway',
                status: 'completed',
                jobId: taskId,
                url: videoUrl,
                model,
                duration,
                ratio,
            };
        } catch (err: any) {
            const detail = err.response?.data?.error || err.response?.data?.message || err.message;
            console.error('[RunwayProvider] Generation error:', err.response?.data || err.message);
            console.warn('[RunwayProvider] Returning simulated response due to API error');
            return this.simulateVideo(prompt);
        }
    }

    async generateCompletion(prompt: any, options: Record<string, any> = {}) {
        return `Runway is a video provider. Use generateVideo instead. Prompt: ${prompt}`;
    }

    headers() {
        return {
            Authorization: `Bearer ${this.apiKey}`,
            'Content-Type': 'application/json',
            'X-Runway-Version': this.apiVersion,
        };
    }

    resolveModel(model = '') {
        const normalized = String(model || '').toLowerCase();
        if (normalized.includes('gen4.5') || normalized.includes('gen45')) return 'gen4.5';
        if (normalized.includes('gen4') || normalized.includes('turbo')) return 'gen4_turbo';
        return 'gen4.5';
    }

    resolveDuration(duration: any) {
        const value = Number(duration) || 5;
        return value >= 10 ? 10 : 5;
    }

    resolveRatio(options: Record<string, any> = {}) {
        const aspectRatio = String(options.aspectRatio || options.ratio || '').trim();
        if (aspectRatio === '9:16') return '720:1280';
        if (aspectRatio === '1:1') return '960:960';
        if (aspectRatio === '4:3') return '1104:832';

        const width = Number(options.width);
        const height = Number(options.height);
        if (width && height) {
            return height > width ? '720:1280' : '1280:720';
        }

        return '1280:720';
    }

    async pollTask(taskId: any, options: Record<string, any> = {}) {
        const intervalMs = Number(options.pollIntervalMs) || 3000;
        const maxAttempts = Number(options.maxPollAttempts) || 120;

        for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
            const response = await axios.get(`${this.baseUrl}/tasks/${taskId}`, {
                headers: this.headers(),
            });

            const task = response.data || {};
            const status = String(task.status || '').toUpperCase();

            if (status === 'SUCCEEDED') return task;
            if (status === 'FAILED' || status === 'CANCELLED') {
                throw new Error(task.failure || task.error || `Runway task ${status.toLowerCase()}`);
            }

            await new Promise((resolve) => setTimeout(resolve, intervalMs));
        }

        throw new Error(`Runway task timed out after ${Math.round((intervalMs * maxAttempts) / 1000)} seconds`);
    }

    simulateVideo(prompt: any) {
        return {
            success: true,
            provider: 'runway',
            mock: true,
            jobId: 'runway_' + Math.random().toString(36).substr(2, 9),
            status: 'completed',
            url: 'https://www.w3schools.com/html/mov_bbb.mp4', 
            message: `Simulated Runway response for: ${prompt}`
        };
    }
}
