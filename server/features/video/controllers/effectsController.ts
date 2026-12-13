import { videoEffectSchema } from '../validations/videoValidations.js';
import { callVideo } from '../../../providers/router.js';
import { extractVideoGenerationResult } from '../services/generationService.js';

export const applyVideoEffect = async (req: any, res: any) => {
    try {
        const validated = videoEffectSchema.parse(req.body);
        const { videoUrl, effectType = 'cyberpunk', intensity = 0.8 } = validated;

        const prompt = `apply ${effectType} visual style, intensity ${intensity}, cinematic grading`;
        const result = await callVideo({
            prompt,
            video_url: videoUrl,
            mode: 'video-fx'
        });

        const { videoUrl: outputUrl } = extractVideoGenerationResult(result);
        res.json({ success: true, videoUrl: outputUrl, effectType });
    } catch (err: any) {
        if (err.name === 'ZodError') return res.status(400).json({ error: 'Validation Error', details: err.errors });
        console.error('[EffectsController] Video effect error:', err);
        res.status(500).json({ error: err.message || 'Failed to apply video effect' });
    }
};
