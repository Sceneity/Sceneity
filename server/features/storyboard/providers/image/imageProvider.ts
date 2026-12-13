import { callImage } from '../../../../providers/router.js';

export class ImageProvider {
    async generate({ prompt, model = 'flux-dev', aspectRatio = '16:9', negativePrompt = '', user }: any) {
        try {
            const result = await callImage(prompt, {
                model,
                aspectRatio,
                negativePrompt,
                user
            });

            const url = typeof result === 'string' ? result : (result.url || result.image || result.result_url);
            return {
                url,
                provider: 'flux',
                model,
                width: aspectRatio === '9:16' ? 1080 : 1920,
                height: aspectRatio === '9:16' ? 1920 : 1080
            };
        } catch (err) {
            console.error('ImageProvider error:', err);
            // Fallback for resilient preview
            const fallbackUrl = `https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=1200&q=80`;
            return {
                url: fallbackUrl,
                provider: 'fallback',
                model: 'fallback',
                width: 1920,
                height: 1080
            };
        }
    }
}

export default new ImageProvider();
