import musicService from '../services/musicService.js';
import { audioQueue } from '../queues/index.js';

class MusicController {
    async generate(req: any, res: any) {
        try {
            const { prompt, options } = req.body;
            // Assumes user authentication middleware attaches user info to req.user
            const userId = req.user?.id || 'mock-user-id'; 

            const result = await musicService.startGeneration(userId, prompt, options);
            
            res.status(202).json({
                success: true,
                message: 'Music generation started',
                data: result
            });
        } catch (error: any) {
            console.error('[MusicController] Error:', error);
            res.status(500).json({ success: false, error: error.message });
        }
    }

    /**
     * Webhook to receive updates from providers (e.g. Replicate, Fal)
     */
    async providerWebhook(req: any, res: any) {
        try {
            const { providerName } = req.params;
            const payload = req.body;
            console.log(`[Webhook] Received from ${providerName}:`, payload);

            // Webhook logic depends on the provider's payload structure.
            // For example, if it indicates completion, we send it to audio processing:
            // if (payload.status === 'succeeded') {
            //     await audioQueue.add('process-audio', {
            //         songId: payload.meta.songId,
            //         userId: payload.meta.userId,
            //         resultUrl: payload.output.audio_url
            //     });
            // }

            res.status(200).send('OK');
        } catch (error) {
            console.error('[Webhook] Error:', error);
            res.status(500).send('Webhook Error');
        }
    }
}

export default new MusicController();
