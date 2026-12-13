import { Worker } from 'bullmq';
import Redis from 'ioredis';
import sharp from 'sharp';
import pool from '../config/db.js';
import { generateImageWithProvider, upscaleImage } from '../features/image/services/generationService.js';
import { getImageBuffer, addFreeWatermark } from '../features/image/services/imageLoaderService.js';
import { isSuccessfulGeneration } from '../features/image/services/creditService.js';
import storageService from '../services/storageService.js';
import path from 'path';
import fs from 'fs';
import { commitGenerationCredits, releaseGenerationCredits } from '../services/generationBillingService.js';

const redisConnection = new (Redis as any)(process.env.REDIS_URL || 'redis://127.0.0.1:6379', {
    maxRetriesPerRequest: null,
});

const worker = new Worker('image-generation', async (job) => {
    const { 
        recordId, userId, prompt, style, width, height, negativePrompt, 
        styleReference, numericStrength, effectiveProvider, effectiveModel, quality,
        cost, userTier, reservationTransactionId
    } = job.data;
    
    console.log(`[ImageWorker] Starting job for record ${recordId}`);

    try {
        let initImageBase64 = undefined;
        if (styleReference) {
            const initImageBuffer = await getImageBuffer(styleReference.url, { maxBytes: 20 * 1024 * 1024 });
            const preparedReference = await sharp(initImageBuffer)
                .rotate()
                .resize({ width: 1440, height: 1440, fit: 'inside', withoutEnlargement: true })
                .jpeg({ quality: 88 })
                .toBuffer();
            initImageBase64 = preparedReference.toString('base64');
        }

        const rawImageResult = await generateImageWithProvider(effectiveProvider, prompt, {
            style_preset: style !== 'none' ? style : undefined,
            width: width, height: height,
            model: effectiveModel, negative_prompt: negativePrompt,
            image: initImageBase64, strength: initImageBase64 ? numericStrength : undefined
        });

        const providerReturnedMock = Boolean(rawImageResult?.mock || rawImageResult?.simulated);
        
        let imageUrl = rawImageResult;
        if (typeof rawImageResult === 'object' && rawImageResult.url) imageUrl = rawImageResult.url;
        
        imageUrl = await upscaleImage(effectiveProvider, imageUrl, quality);
        imageUrl = await addFreeWatermark(imageUrl, userTier || 'free');

        // Download locally to upload to storage service
        const tempPath = path.resolve(`temp_image_${recordId}.jpg`);
        const imageBuffer = await getImageBuffer(imageUrl, { maxBytes: 50 * 1024 * 1024 });
        await fs.promises.writeFile(tempPath, imageBuffer);
        
        const finalUrl = await (storageService as any).uploadFile(tempPath, `images/${recordId}.jpg`, 'image/jpeg');
        await fs.promises.unlink(tempPath);

        const generationOutcome = { success: true, kind: 'image', output: finalUrl, status: 'completed', mock: providerReturnedMock };
        if (!isSuccessfulGeneration(generationOutcome)) {
            throw new Error('Image provider returned no usable image');
        }

        await pool.query(
            `UPDATE image_generations SET image_url = $1, status = 'completed' WHERE id = $2`,
            [finalUrl, recordId]
        );

        // Commit credit reservation on success
        if (reservationTransactionId) {
            const committed = await commitGenerationCredits(reservationTransactionId);
            if (committed) {
                console.log(`[ImageWorker] Credits committed for job ${recordId}`);
            } else {
                console.warn(`[ImageWorker] Credit commit returned false for job ${recordId} — reservation may already be committed`);
            }
        }

        console.log(`[ImageWorker] Completed job ${recordId}. Final URL: ${finalUrl}`);
        
        return { success: true, url: finalUrl };

    } catch (error) {
        console.error(`[ImageWorker] Error for record ${recordId}:`, error);
        await pool.query(
            `UPDATE image_generations SET status = 'failed' WHERE id = $1`,
            [recordId]
        );

        // Release credit reservation on final failure only
        if (reservationTransactionId && job.attemptsMade >= (job.opts.attempts || 3) - 1) {
            try {
                const released = await releaseGenerationCredits(reservationTransactionId);
                console.log(`[ImageWorker] Credits ${released ? 'released' : 'release-skipped'} for failed job ${recordId}`);
            } catch (releaseErr) {
                console.error(`[ImageWorker] Credit release error for ${recordId}:`, releaseErr);
            }
        }

        throw error;
    }
}, { connection: redisConnection });

export default worker;
