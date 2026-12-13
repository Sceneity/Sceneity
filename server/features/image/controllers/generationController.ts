import sharp from 'sharp';
import pool from '../../../config/db.js';
import { getDefaultProvider } from '../../../config/pricing.js';
import { normalizeImageUrl, extractImageUrl } from '../utils/imageFormatting.js';
import { buildEnhancedPrompt } from '../services/promptEnhancementService.js';
import { checkCredits, isSuccessfulGeneration } from '../services/creditService.js';
import { reserveGenerationCredits, commitGenerationCredits, releaseGenerationCredits, getGenerationOperationId } from '../../../services/generationBillingService.js';
import { generateImageWithProvider, upscaleImage } from '../services/generationService.js';
import { getImageBuffer, addFreeWatermark } from '../services/imageLoaderService.js';
import { materializeImageUrl } from '../services/imageUrlStorage.js';
import { normalizeStyleReference } from '../services/styleReference.js';
import { designImageSchema, relativeImageSchema } from '../validations/imageValidations.js';
import { callImage } from '../../../providers/router.js';

const DEFAULT_IMAGE_PROVIDER = 'flux';
const DEFAULT_FLUX_MODEL = 'flux-1-schnell';

export const designImage = async (req: any, res: any) => {
    const startTime = Date.now();
    let reservationTransactionId: any = null;
    try {
        const validated = designImageSchema.parse(req.body);
        const { 
            prompt, provider, model, style, quality, width, height, negativePrompt,
            referenceImage, references, character, element, colour, effect, promptStrength, strength, tune,
            seed, batchCount
        } = validated;

        const requestedStrength = Number(strength ?? promptStrength ?? 0.75);
        const numericStrength = Number.isFinite(requestedStrength) ? Math.max(0.1, Math.min(1.0, requestedStrength)) : 0.75;
        const hasReferencePayload = Boolean(referenceImage) || (Array.isArray(references) && references.length > 0);
        const styleReference = normalizeStyleReference(referenceImage, references);

        if (hasReferencePayload && !styleReference) {
            return res.status(400).json({ error: 'A valid style reference image is required' });
        }

        const enhancedPrompt = buildEnhancedPrompt({
            prompt, style, character, element, colour, effect, tune, numericStrength, styleReference, negativePrompt
        });

        const userTier = (req.user?.plan || 'free').toLowerCase();
        const tierDefault = getDefaultProvider(userTier, 'image');
        const effectiveProvider = (userTier === 'power' || userTier === 'admin') 
            ? 'gpt-image' : (provider || tierDefault || DEFAULT_IMAGE_PROVIDER);
        const effectiveModel = model || (effectiveProvider === 'gpt-image' ? 'dall-e-3' : (effectiveProvider === DEFAULT_IMAGE_PROVIDER ? DEFAULT_FLUX_MODEL : undefined));

        if ((effectiveProvider === 'gpt-image' || effectiveProvider === 'dall-e-3') && userTier !== 'power' && userTier !== 'admin') {
            return res.status(403).json({
                success: false, error: 'OpenAI GPT Image API generator requires a Power Subscription tier.',
                requiresTier: 'power', purchaseUrl: '/pricing'
            });
        }

        const userId = req.user?.id;
        const creditCheck = await checkCredits(userId, userTier, 'generate', quality);
        if (!creditCheck.hasEnough) {
            return res.status(402).json({
                success: false, error: 'Insufficient credits',
                creditsNeeded: creditCheck.cost, creditsAvailable: creditCheck.available, purchaseUrl: '/pricing'
            });
        }

        // Reserve credits atomically before calling AI provider
        const clientRequestId = req.body?.clientRequestId || null;
        const operationId = getGenerationOperationId(req, clientRequestId);
        let reservationTransactionId = null;
        if (userId && userTier !== 'admin') {
            const reservation = await reserveGenerationCredits({
                req, userId, amount: creditCheck.cost,
                reason: `image_generation:design:${effectiveProvider}`,
                service: 'image_generation',
                model: effectiveModel,
                operationId,
                metadata: { action: 'design', quality, clientRequestId }
            });
            if (!reservation.success) {
                return res.status(402).json({
                    success: false, error: reservation.error || 'Insufficient credits',
                    creditsNeeded: creditCheck.cost, purchaseUrl: '/pricing'
                });
            }
            reservationTransactionId = reservation.transactionId;
        }

        let initImageBase64 = undefined;
        if (styleReference) {
            try {
                const refUrl = normalizeImageUrl(req, styleReference.url);
                const initImageBuffer = await getImageBuffer(refUrl, { maxBytes: 20 * 1024 * 1024 });
                const preparedReference = await sharp(initImageBuffer)
                    .rotate()
                    .resize({ width: 1440, height: 1440, fit: 'inside', withoutEnlargement: true })
                    .jpeg({ quality: 88 })
                    .toBuffer();
                initImageBase64 = preparedReference.toString('base64');
            } catch (err: any) {
                console.warn('[GenerationController] Note on reference buffer:', err.message);
                // Prompt instruction remains applied
            }
        }

        // Direct AI Generation with Provider
        const rawImageResult = await generateImageWithProvider(effectiveProvider, enhancedPrompt, {
            style_preset: style !== 'none' ? style : undefined,
            width: width || 1024,
            height: height || 1024,
            model: effectiveModel,
            negative_prompt: negativePrompt,
            image: initImageBase64,
            strength: initImageBase64 ? numericStrength : undefined,
            seed: seed !== undefined && seed !== '' ? Number(seed) : undefined
        });

        const providerReturnedMock = Boolean(rawImageResult?.mock || rawImageResult?.simulated);
        let generatedUrl = normalizeImageUrl(req, rawImageResult);

        // Upscale if requested
        if (quality === '2k' || quality === '4k') {
            try {
                generatedUrl = normalizeImageUrl(req, await upscaleImage(effectiveProvider, generatedUrl, quality));
            } catch (upscaleErr: any) {
                console.warn('[GenerationController] Upscale warning:', upscaleErr.message);
            }
        }

        generatedUrl = await addFreeWatermark(generatedUrl, userTier);
        generatedUrl = await materializeImageUrl(req, generatedUrl);

        const generationOutcome = {
            success: true,
            kind: 'image',
            output: generatedUrl,
            status: 'completed',
            mock: providerReturnedMock,
        };

        if (!isSuccessfulGeneration(generationOutcome)) {
            // Release reservation — generation did not produce usable output
            if (reservationTransactionId) {
                await releaseGenerationCredits(reservationTransactionId).catch(err =>
                    console.error('[GenerationController] Credit release error:', err.message)
                );
            }
            return res.status(502).json({ success: false, error: 'Image provider returned no usable image', creditsCharged: 0 });
        }

        const generationTime = Date.now() - startTime;

        // Commit credit reservation — generation succeeded
        let creditsCharged = 0;
        if (reservationTransactionId) {
            const committed = await commitGenerationCredits(reservationTransactionId);
            creditsCharged = committed ? creditCheck.cost : 0;
        }

        // Save generation to Database
        let savedId = null;
        if (userId && generatedUrl) {
            try {
                let finalW = width || 1024;
                let finalH = height || 1024;
                if (quality === '2k') { finalW *= 2; finalH *= 2; }
                if (quality === '4k') { finalW *= 4; finalH *= 4; }

                const result = await pool.query(
                    `INSERT INTO image_generations (user_id, prompt, style, provider, width, height, negative_prompt, status, image_url, reference_image_url, reference_type, reference_source, reference_strength)
                     VALUES ($1, $2, $3, $4, $5, $6, $7, 'completed', $8, $9, $10, $11, $12) RETURNING id`,
                    [
                        userId, prompt, style || 'none', effectiveProvider, finalW, finalH, negativePrompt || null,
                        generatedUrl, styleReference?.url || null, styleReference ? 'style' : null,
                        styleReference?.source || null, styleReference ? numericStrength : null
                    ]
                );
                savedId = result.rows[0]?.id;
            } catch (dbErr: any) {
                console.error('[GenerationController] DB save error (non-fatal):', dbErr.message);
            }
        }

        res.json({
            success: true,
            id: savedId,
            url: generatedUrl,
            imageUrl: generatedUrl,
            image: generatedUrl,
            prompt,
            style: style || 'none',
            provider: effectiveProvider,
            model: effectiveModel,
            quality,
            seed: seed || null,
            generationTime,
            creditsCharged,
            referenceImage: styleReference ? {
                type: styleReference.source || 'preset',
                presetId: styleReference.presetId || null,
                url: styleReference.url,
                name: styleReference.name,
                strength: numericStrength
            } : null
        });

    } catch (err: any) {
        if (err.name === 'ZodError') return res.status(400).json({ error: 'Validation Error', details: err.errors });
        console.error('[GenerationController] Design error:', err);
        // Release reservation on unexpected failure
        if (typeof reservationTransactionId !== 'undefined' && reservationTransactionId) {
            await releaseGenerationCredits(reservationTransactionId).catch(releaseErr =>
                console.error('[GenerationController] Credit release error:', releaseErr.message)
            );
        }
        res.status(500).json({ error: err.message || 'Image generation failed', creditsCharged: 0 });
    }
};

export const generateRelativeImage = async (req: any, res: any) => {
    try {
        const validated = relativeImageSchema.parse(req.body);
        const { prompt, referenceImageUrl, similarityStrength, aspectRatio, style } = validated;

        const { STYLE_MAP } = await import('../services/promptEnhancementService.js');
        const enhancedPrompt = `${prompt}, maintaining visual consistency with reference image, ${(STYLE_MAP as Record<string, string>)[style] || ''}`;
        
        const result = await callImage({
            prompt: enhancedPrompt, image_url: referenceImageUrl,
            strength: parseFloat(String(similarityStrength)), aspect_ratio: aspectRatio, mode: 'img2img'
        });

        const imageUrl = extractImageUrl(result);
        const finalUrl = await (materializeImageUrl as any)(req, imageUrl, 'relative');

        if (req.user?.id) {
            await pool.query(
                `INSERT INTO image_generations (user_id, prompt, image_url, reference_image_url, reference_type, mode)
                 VALUES ($1, $2, $3, $4, 'img2img', 'img2img')`,
                [req.user.id, prompt, finalUrl, referenceImageUrl]
            );
        }

        res.json({ success: true, imageUrl: finalUrl, originalPrompt: prompt });
    } catch (err: any) {
        if (err.name === 'ZodError') return res.status(400).json({ error: 'Validation Error', details: err.errors });
        console.error('[GenerationController] Relative image error:', err);
        res.status(500).json({ error: err.message || 'Failed to generate relative image' });
    }
};
