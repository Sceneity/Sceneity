import { Worker } from 'bullmq';
import Redis from 'ioredis';
import pool from '../config/db.js';
import { generateVideoWithProvider, extractVideoGenerationResult } from '../features/video/services/generationService.js';
import { isSuccessfulGeneration } from '../features/video/services/creditService.js';
import storageService from '../services/storageService.js';
import path from 'path';
import fs from 'fs';
import axios from 'axios';
import { commitGenerationCredits, releaseGenerationCredits } from '../services/generationBillingService.js';

const redisConnection = new (Redis as any)(process.env.REDIS_URL || 'redis://127.0.0.1:6379', {
    maxRetriesPerRequest: null,
});

const worker = new Worker('video-generation', async (job) => {
    const { 
        recordId, userId, prompt, style, width, height, negativePrompt, 
        effectiveProvider, duration, quality, audio, aspectRatio, cost,
        reservationTransactionId
    } = job.data;
    
    console.log(`[VideoWorker] Starting job for record ${recordId}`);

    try {
        const result = await generateVideoWithProvider(effectiveProvider, prompt, {
            duration, width, height, quality, audio, aspectRatio, fps: 24
        });

        const { videoUrl, jobId, status } = extractVideoGenerationResult(result);

        const generationOutcome = { success: true, kind: 'video', output: videoUrl, status, mock: Boolean(result?.mock || result?.simulated) };
        const generationCompleted = isSuccessfulGeneration(generationOutcome);

        if (!generationCompleted && status !== 'completed') {
            throw new Error(`Video not completed instantly. Status: ${status}. JobId: ${jobId}`);
        }

        // Download locally to upload to storage service
        let finalUrl = videoUrl;
        if (videoUrl && videoUrl.startsWith('http')) {
            const tempPath = path.resolve(`temp_video_${recordId}.mp4`);
            const writer = fs.createWriteStream(tempPath);
            const response = await axios({
                url: videoUrl,
                method: 'GET',
                responseType: 'stream'
            });
            response.data.pipe(writer);
            await new Promise<void>((resolve, reject) => {
                writer.on('finish', resolve);
                writer.on('error', reject);
            });
            finalUrl = await (storageService as any).uploadFile(tempPath, `videos/${recordId}.mp4`, 'video/mp4');
            await fs.promises.unlink(tempPath);
        }

        await pool.query(
            `UPDATE video_generations SET video_url = $1, status = 'completed' WHERE id = $2`,
            [finalUrl, recordId]
        );

        if (reservationTransactionId) {
            const committed = await commitGenerationCredits(reservationTransactionId);
            if (committed) {
                console.log(`[VideoWorker] Credits committed for job ${recordId}`);
            } else {
                console.warn(`[VideoWorker] Credit commit returned false for job ${recordId}`);
            }
        }

        console.log(`[VideoWorker] Completed job ${recordId}. Final URL: ${finalUrl}`);
        
        return { success: true, url: finalUrl };

    } catch (error) {
        console.error(`[VideoWorker] Error for record ${recordId}:`, error);
        await pool.query(
            `UPDATE video_generations SET status = 'failed' WHERE id = $1`,
            [recordId]
        );
        if (reservationTransactionId && job.attemptsMade >= (job.opts.attempts || 3) - 1) {
            try {
                const released = await releaseGenerationCredits(reservationTransactionId);
                console.log(`[VideoWorker] Credits ${released ? 'released' : 'release-skipped'} for failed job ${recordId}`);
            } catch (releaseErr) {
                console.error(`[VideoWorker] Credit release error for ${recordId}:`, releaseErr);
            }
        }
        throw error;
    }
}, { connection: redisConnection });

export default worker;
