import pool from '../../../config/db.js';
import { editImageSchema } from '../validations/imageValidations.js';
import { checkCredits, chargeCredits, isSuccessfulGeneration } from '../services/creditService.js';
import { processAIEdit } from '../services/generationService.js';
import { getImageBuffer, addFreeWatermark } from '../services/imageLoaderService.js';
import { materializeImageUrl } from '../services/imageUrlStorage.js';
import { normalizeImageUrl } from '../utils/imageFormatting.js';

export const editImage = async (req: any, res: any) => {
    try {
        const validated = editImageSchema.parse(req.body);
        const { instruction, image, provider } = validated;

        const effectiveProvider = provider || 'gemini-2.0-flash-exp';
        const userTier = req.user?.plan || 'free';
        const userId = req.user?.id;

        const creditCheck = await checkCredits(userId, userTier, 'edit', null);
        if (!creditCheck.hasEnough) {
            return res.status(402).json({
                success: false, error: 'Insufficient credits',
                creditsNeeded: creditCheck.cost, creditsAvailable: creditCheck.available, purchaseUrl: '/pricing'
            });
        }

        let imageData = image.data;
        if (!imageData && image.url) {
            const sourceUrl = normalizeImageUrl(req, image.url);
            const sourceBuffer = await getImageBuffer(sourceUrl);
            imageData = sourceBuffer.toString('base64');
        }

        let { imageUrl, rawReply } = await processAIEdit(instruction, imageData, effectiveProvider);

        if (imageUrl) {
            imageUrl = normalizeImageUrl(req, imageUrl);
        } else {
            return res.json({
                success: false, error: 'No image was produced. Try rephrasing your instruction.',
                rawReply: typeof rawReply === 'string' ? rawReply : null, provider: effectiveProvider,
            });
        }

        imageUrl = await addFreeWatermark(imageUrl, userTier);
        imageUrl = await materializeImageUrl(req, imageUrl);

        const generationOutcome = { success: true, kind: 'image', output: imageUrl, status: 'completed', mock: Boolean(rawReply?.mock || rawReply?.simulated) };
        if (!isSuccessfulGeneration(generationOutcome)) {
            return res.status(502).json({ success: false, error: 'Image editor returned no usable image', creditsCharged: 0 });
        }

        const deduction = await chargeCredits(req, userId, creditCheck.cost, effectiveProvider, generationOutcome, { action: 'edit' });
        if (deduction && !deduction.success) {
            return res.status(402).json({
                success: false, error: 'Insufficient credits', creditsNeeded: creditCheck.cost, purchaseUrl: '/pricing'
            });
        }

        if (userId && imageUrl) {
            try {
                await pool.query(
                    `INSERT INTO image_generations (user_id, prompt, style, provider, image_url) VALUES ($1, $2, 'edit', $3, $4)`,
                    [userId, `[EDIT] ${instruction}`, effectiveProvider, imageUrl]
                );
            } catch (dbErr: any) {
                console.error('[EditController] DB save edit error:', dbErr.message);
            }
        }

        res.json({
            success: true, image: imageUrl, image_url: imageUrl, url: imageUrl,
            rawReply: typeof rawReply === 'string' ? rawReply : null, provider: effectiveProvider,
            creditsCharged: deduction?.creditsCharged || 0, remainingCredits: deduction?.remainingCredits || null,
        });

    } catch (err: any) {
        if (err.name === 'ZodError') return res.status(400).json({ error: 'Validation Error', details: err.errors });
        console.error('[EditController] Edit error:', err);
        res.status(500).json({ error: 'Image editing failed', details: err.message, creditsCharged: 0 });
    }
};
