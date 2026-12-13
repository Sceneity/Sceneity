import pool from '../../../config/db.js';
import { getDefaultProvider } from '../../../config/pricing.js';
import { generateVideoSchema, animateImageSchema, enhancePromptSchema } from '../validations/videoValidations.js';
import { checkVideoAccessAndCredits, chargeVideoCredits, isSuccessfulGeneration } from '../services/creditService.js';
import { reserveGenerationCredits, commitGenerationCredits, releaseGenerationCredits, getGenerationOperationId } from '../../../services/generationBillingService.js';
import { buildEnhancedVideoPrompt, enhanceCinematicPrompt, generateVideoWithProvider, extractVideoGenerationResult } from '../services/generationService.js';
import { callVideo } from '../../../providers/router.js';

export const generateVideo = async (req: any, res: any) => {
    const startTime = Date.now();
    let reservationTransactionId: any = null;
    try {
        const validated = generateVideoSchema.parse(req.body);
        const { 
            prompt, provider, style, cameraMotion, motionStrength, 
            imageUrl, startImageUrl, endImageUrl, duration, width, height, 
            negativePrompt, quality, includeAudio, aspectRatio, fps, mode 
        } = validated;

        const effectiveImageUrl = imageUrl || startImageUrl || null;
        const effectiveEndImageUrl = endImageUrl || null;
        const effectiveMode = mode || (effectiveImageUrl ? 'img2video' : 'text2video');

        const enhancedPrompt = buildEnhancedVideoPrompt(prompt, style, negativePrompt, cameraMotion, motionStrength, fps);
        
        const userTier = req.user?.plan || req.user?.tier || 'free';
        const tierDefault = getDefaultProvider(userTier, 'video');
        const effectiveProvider = provider || tierDefault || 'fal';
        const effectiveDuration = duration || 5;
        const userId = req.user?.id;

        const accessCheck = await checkVideoAccessAndCredits(userId, userTier, effectiveProvider, effectiveDuration, quality, 'generate');
        if (!accessCheck.allowed) {
            return res.status(accessCheck.creditsNeeded ? 402 : 403).json({
                success: false,
                error: accessCheck.error,
                creditsNeeded: accessCheck.creditsNeeded,
                creditsAvailable: accessCheck.available,
                purchaseUrl: accessCheck.purchaseUrl
            });
        }

        // Reserve credits atomically before calling AI provider
        const clientRequestId = req.body?.clientRequestId || null;
        const operationId = getGenerationOperationId(req, clientRequestId);
        if (userId && userTier !== 'admin') {
            const reservation = await reserveGenerationCredits({
                req, userId, amount: accessCheck.cost,
                reason: `video_generation:generate:${effectiveProvider}`,
                service: 'video_generation',
                model: effectiveProvider,
                operationId,
                metadata: { action: 'generate', duration: effectiveDuration, quality, clientRequestId }
            });
            if (!reservation.success) {
                return res.status(402).json({
                    success: false, error: reservation.error || 'Insufficient credits',
                    creditsNeeded: accessCheck.cost, purchaseUrl: '/pricing'
                });
            }
            reservationTransactionId = reservation.transactionId;
        }

        // Execute generation via provider router
        try {
            const providerResult = await generateVideoWithProvider(effectiveProvider, enhancedPrompt, {
                duration: effectiveDuration,
                width: width || 1280,
                height: height || 720,
                quality: quality || '720',
                audio: includeAudio || false,
                aspectRatio: aspectRatio || '16:9',
                fps: fps || 24,
                imageUrl: effectiveImageUrl,
                image_url: effectiveImageUrl,
                endImageUrl: effectiveEndImageUrl,
                end_image_url: effectiveEndImageUrl,
                cameraMotion: cameraMotion || 'none',
                motionStrength: motionStrength || 1.0,
                mode: effectiveMode
            });

            const { videoUrl, jobId, status } = extractVideoGenerationResult(providerResult);
            const genTimeMs = Date.now() - startTime;

            let savedId = null;
            if (userId) {
                try {
                    const dbResult = await pool.query(
                        `INSERT INTO video_generations (
                            user_id, prompt, style, provider, video_url, duration, width, height, 
                            status, job_id, negative_prompt, quality, aspect_ratio, include_audio, generation_time_ms
                        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15) RETURNING id`,
                        [
                            userId, prompt, style || 'none', effectiveProvider, videoUrl || '', 
                            effectiveDuration, width || 1280, height || 720, status || 'completed', 
                            jobId, negativePrompt || null, quality || 'standard', aspectRatio || '16:9', 
                            includeAudio || false, genTimeMs
                        ]
                    );
                    savedId = dbResult.rows[0]?.id;
                } catch (dbErr: any) {
                    console.warn('[GenerationController] DB save note:', dbErr.message);
                }
            }

            // Commit credit reservation on successful generation
            if (videoUrl && reservationTransactionId) {
                await commitGenerationCredits(reservationTransactionId);
            } else if (!videoUrl && reservationTransactionId) {
                await releaseGenerationCredits(reservationTransactionId).catch(err =>
                    console.error('[GenerationController] Credit release error:', err.message)
                );
            }

            return res.json({
                success: true,
                id: savedId,
                video: videoUrl,
                videoUrl,
                status: status || 'completed',
                jobId,
                provider: effectiveProvider,
                prompt,
                style: style || 'none',
                cameraMotion: cameraMotion || 'none',
                quality,
                duration: effectiveDuration,
                aspectRatio: aspectRatio || '16:9',
                generationTime: Math.round(genTimeMs / 1000),
                creditsCharged: videoUrl ? accessCheck.cost : 0
            });

        } catch (genErr: any) {
            console.error('[GenerationController] Provider execution error:', genErr);
            // Release reservation on provider failure
            if (reservationTransactionId) {
                await releaseGenerationCredits(reservationTransactionId).catch(releaseErr =>
                    console.error('[GenerationController] Credit release error:', releaseErr.message)
                );
            }
            return res.status(500).json({
                error: genErr.message || 'Video generation failed',
                details: genErr.message,
                creditsCharged: 0
            });
        }

    } catch (err: any) {
        if (err.name === 'ZodError') return res.status(400).json({ error: 'Validation Error', details: err.errors });
        console.error('[GenerationController] Generate error:', err);
        // Release reservation on unexpected failure
        if (typeof reservationTransactionId !== 'undefined' && reservationTransactionId) {
            await releaseGenerationCredits(reservationTransactionId).catch(releaseErr =>
                console.error('[GenerationController] Credit release error:', releaseErr.message)
            );
        }
        res.status(500).json({ error: 'Video generation failed', details: err.message, creditsCharged: 0 });
    }
};

export const animateImageToVideo = async (req: any, res: any) => {
    let reservationTransactionId: any = null;
    try {
        const validated = animateImageSchema.parse(req.body);
        const { 
            imageUrl, endImageUrl, prompt = 'animate image with natural smooth camera motion', 
            cameraMotion = 'none', motionStrength = 1.0, duration = 5, aspectRatio = '16:9', quality = '720', provider 
        } = validated;

        const enhancedPrompt = (buildEnhancedVideoPrompt as any)(prompt, 'cinematic', '', cameraMotion, motionStrength);
        const userTier = req.user?.plan || req.user?.tier || 'free';
        const effectiveProvider = provider || 'fal';

        const accessCheck = await checkVideoAccessAndCredits(req.user?.id, userTier, effectiveProvider, duration, quality, 'generate');
        if (!accessCheck.allowed) {
            return res.status(accessCheck.creditsNeeded ? 402 : 403).json({
                success: false,
                error: accessCheck.error,
                creditsNeeded: accessCheck.creditsNeeded,
                creditsAvailable: accessCheck.available
            });
        }

        // Reserve credits before provider call
        const clientRequestId = req.body?.clientRequestId || null;
        const operationId = getGenerationOperationId(req, clientRequestId);
        if (req.user?.id && userTier !== 'admin') {
            const reservation = await reserveGenerationCredits({
                req, userId: req.user.id, amount: accessCheck.cost,
                reason: `video_generation:img2video:${effectiveProvider}`,
                service: 'video_generation',
                model: effectiveProvider,
                operationId,
                metadata: { action: 'img2video', duration, quality, clientRequestId }
            });
            if (!reservation.success) {
                return res.status(402).json({
                    success: false, error: reservation.error || 'Insufficient credits',
                    creditsNeeded: accessCheck.cost, purchaseUrl: '/pricing'
                });
            }
            reservationTransactionId = reservation.transactionId;
        }

        const result = await generateVideoWithProvider(effectiveProvider, enhancedPrompt, {
            imageUrl,
            image_url: imageUrl,
            endImageUrl,
            end_image_url: endImageUrl,
            duration,
            aspectRatio,
            quality,
            cameraMotion,
            motionStrength,
            mode: 'img2video'
        });

        const { videoUrl, jobId, status } = extractVideoGenerationResult(result);

        if (req.user?.id && videoUrl) {
            try {
                await pool.query(
                    `INSERT INTO video_generations (user_id, prompt, video_url, duration, provider, quality, aspect_ratio, status)
                     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
                    [req.user.id, prompt, videoUrl, duration, effectiveProvider, quality, aspectRatio, status]
                );
                // Commit reservation on success
                if (reservationTransactionId) {
                    await commitGenerationCredits(reservationTransactionId);
                }
            } catch (dbErr: any) {
                console.warn('[GenerationController] DB save note:', dbErr.message);
            }
        } else if (!videoUrl && reservationTransactionId) {
            await releaseGenerationCredits(reservationTransactionId).catch(err =>
                console.error('[GenerationController] Credit release error:', err.message)
            );
        }

        res.json({
            success: true,
            video: videoUrl,
            videoUrl,
            duration,
            originalImage: imageUrl,
            endImage: endImageUrl || null,
            cameraMotion,
            creditsCharged: videoUrl ? accessCheck.cost : 0
        });
    } catch (err: any) {
        if (err.name === 'ZodError') return res.status(400).json({ error: 'Validation Error', details: err.errors });
        console.error('[GenerationController] Image to video error:', err);
        if (typeof reservationTransactionId !== 'undefined' && reservationTransactionId) {
            await releaseGenerationCredits(reservationTransactionId).catch(releaseErr =>
                console.error('[GenerationController] Credit release error:', releaseErr.message)
            );
        }
        res.status(500).json({ error: err.message || 'Failed to animate image to video' });
    }
};

export const enhancePrompt = async (req: any, res: any) => {
    try {
        const validated = enhancePromptSchema.parse(req.body);
        const { prompt, style = 'cinematic', cameraMotion = 'none' } = validated;

        const enhanced = enhanceCinematicPrompt(prompt, style, cameraMotion);

        res.json({
            success: true,
            originalPrompt: prompt,
            enhancedPrompt: enhanced
        });
    } catch (err: any) {
        if (err.name === 'ZodError') return res.status(400).json({ error: 'Validation Error', details: err.errors });
        console.error('[GenerationController] Enhance prompt error:', err);
        res.status(500).json({ error: err.message || 'Failed to enhance prompt' });
    }
};

