import { callImage } from '../../../providers/router.js';
import { materializeImageUrl } from '../services/imageUrlStorage.js';
import { extractImageUrl } from '../utils/imageFormatting.js';
import { imageEffectSchema } from '../validations/imageValidations.js';

export const relightImage = async (req: any, res: any) => {
    try {
        const validated = imageEffectSchema.parse(req.body);
        const { imageUrl, lightDirection = 'left', lightColor = 'warm' } = validated;

        const prompt = `relight subject, light source from ${lightDirection}, ${lightColor} ambient glow, studio lighting`;
        const result = await callImage({
            prompt,
            image_url: imageUrl,
            mode: 'img2img',
            strength: 0.45
        });

        const finalUrl = await (materializeImageUrl as any)(req, extractImageUrl(result), 'relight');
        res.json({ success: true, imageUrl: finalUrl });
    } catch (err: any) {
        if (err.name === 'ZodError') return res.status(400).json({ error: 'Validation Error', details: err.errors });
        console.error('[EffectsController] Relight image error:', err);
        res.status(500).json({ error: err.message || 'Failed to relight image' });
    }
};

export const restoreFaceImage = async (req: any, res: any) => {
    try {
        const validated = imageEffectSchema.parse(req.body);
        const { imageUrl } = validated;

        const prompt = 'high resolution facial restoration, crisp eye details, smooth skin, GFPGAN enhanced photorealism';
        const result = await callImage({
            prompt,
            image_url: imageUrl,
            mode: 'img2img',
            strength: 0.3
        });

        const finalUrl = await (materializeImageUrl as any)(req, extractImageUrl(result), 'face-restore');
        res.json({ success: true, imageUrl: finalUrl });
    } catch (err: any) {
        if (err.name === 'ZodError') return res.status(400).json({ error: 'Validation Error', details: err.errors });
        console.error('[EffectsController] Restore face error:', err);
        res.status(500).json({ error: err.message || 'Failed to restore face' });
    }
};
