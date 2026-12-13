import { callVideo } from '../../../../providers/router.js';

export class VideoProvider {
    async generate({ prompt, imageUrl, duration = 4.0, model = 'kling', user }: any) {
        try {
            const result = await callVideo(prompt, {
                imageUrl,
                duration,
                model,
                user
            });

            const url = typeof result === 'string' ? result : (result.url || result.video || result.result_url);
            return {
                url,
                provider: 'kling',
                model,
                duration
            };
        } catch (err: any) {
            console.error('VideoProvider error:', err);
            throw new Error(`Video generation failed: ${err.message || 'Unknown provider error'}`);
        }
    }
}

export default new VideoProvider();
