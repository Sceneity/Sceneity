import { Worker } from 'bullmq';
import Redis from 'ioredis';
import fs from 'fs';
import path from 'path';
import axios from 'axios';
import audioService from '../services/audioService.js';
import storageService from '../services/storageService.js';
import { notificationQueue } from '../queues/index.js';
import { commitGenerationCredits, releaseGenerationCredits } from '../services/generationBillingService.js';

const redisConnection = new (Redis as any)(process.env.REDIS_URL || 'redis://127.0.0.1:6379', {
    maxRetriesPerRequest: null,
});

const worker = new Worker('audio-processing', async (job) => {
    const { songId, userId, resultUrl, options, reservationTransactionId } = job.data;
    console.log(`[AudioWorker] Starting processing for song ${songId}`);

    await notificationQueue.add('status-update', { userId, songId, status: 'Audio Processing' });

    try {
        // 1. Download file locally
        const tempInput = path.resolve(`temp_input_${songId}.mp3`);
        const writer = fs.createWriteStream(tempInput);
        const response = await axios({
            url: resultUrl,
            method: 'GET',
            responseType: 'stream'
        });
        response.data.pipe(writer);
        
        await new Promise<void>((resolve, reject) => {
            writer.on('finish', resolve);
            writer.on('error', reject);
        });

        // 2. Process with ffmpeg
        const tempOutput = path.resolve(`temp_output_${songId}.mp3`);
        await audioService.processAudio(tempInput, tempOutput, { normalize: true, ...options });

        await notificationQueue.add('status-update', { userId, songId, status: 'Uploading' });

        // 4. Upload to S3/R2
        const finalUrl = await (storageService as any).uploadFile(tempOutput, `audio/${songId}.mp3`);
        const finalWaveUrl = '/mock/waveform.png';

        // Commit credit reservation on success
        if (reservationTransactionId) {
            const committed = await commitGenerationCredits(reservationTransactionId);
            if (committed) {
                console.log(`[AudioWorker] Credits committed for song ${songId}`);
            } else {
                console.warn(`[AudioWorker] Credit commit returned false for song ${songId}`);
            }
        }

        console.log(`[AudioWorker] Audio processed and uploaded: ${finalUrl}`);
        
        await notificationQueue.add('status-update', { userId, songId, status: 'Completed', finalUrl, finalWaveUrl });

        // 6. Cleanup local files
        fs.unlinkSync(tempInput);
        fs.unlinkSync(tempOutput);

    } catch (error: any) {
        console.error(`[AudioWorker] Error:`, error);

        // Release credit reservation on final failure only
        if (reservationTransactionId && job.attemptsMade >= (job.opts.attempts || 3) - 1) {
            try {
                const released = await releaseGenerationCredits(reservationTransactionId);
                console.log(`[AudioWorker] Credits ${released ? 'released' : 'release-skipped'} for failed song ${songId}`);
            } catch (releaseErr) {
                console.error(`[AudioWorker] Credit release error for ${songId}:`, releaseErr);
            }
        }

        await notificationQueue.add('status-update', { userId, songId, status: 'Failed', error: error.message });
        throw error;
    }
}, { connection: redisConnection });

export default worker;
