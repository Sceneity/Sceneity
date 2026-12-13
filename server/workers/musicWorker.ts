import { Worker } from 'bullmq';
import Redis from 'ioredis';
import providerManager from '../providers/providerManager.js';
import { audioQueue, notificationQueue } from '../queues/index.js';
import { commitGenerationCredits, releaseGenerationCredits } from '../services/generationBillingService.js';

const redisConnection = new (Redis as any)(process.env.REDIS_URL || 'redis://127.0.0.1:6379', {
    maxRetriesPerRequest: null,
});

const worker = new Worker('music-generation', async (job) => {
    const { songId, userId, prompt, options, reservationTransactionId } = job.data;
    console.log(`[MusicWorker] Starting job for song ${songId}`);

    await notificationQueue.add('status-update', { userId, songId, status: 'Generating Music' });

    try {
        const { provider, result } = await providerManager.generateMusic(prompt, options);

        let status = result.status;
        let resultUrl = result.resultUrl;
        let providerJobId = result.jobId;

        // Simple Polling Loop if not completed
        while (status === 'processing' || status === 'queued') {
            await new Promise(res => setTimeout(res, 5000));
            const check = await providerManager.getProvider(provider).checkGenerationStatus(providerJobId);
            status = check.status;
            resultUrl = check.resultUrl;
            if (check.error) throw new Error(check.error);
        }

        console.log(`[MusicWorker] Music generated: ${resultUrl}`);

        // Pass to audio processing queue (forward the reservationTransactionId)
        await audioQueue.add('process-audio', {
            songId,
            userId,
            providerJobId,
            provider,
            resultUrl,
            options,
            reservationTransactionId
        });

    } catch (error: any) {
        console.error(`[MusicWorker] Error: ${error.message}`);

        // Release credit reservation on final failure only
        if (reservationTransactionId && job.attemptsMade >= (job.opts.attempts || 3) - 1) {
            try {
                const released = await releaseGenerationCredits(reservationTransactionId);
                console.log(`[MusicWorker] Credits ${released ? 'released' : 'release-skipped'} for failed song ${songId}`);
            } catch (releaseErr) {
                console.error(`[MusicWorker] Credit release error for ${songId}:`, releaseErr);
            }
        }

        await notificationQueue.add('status-update', { userId, songId, status: 'Failed', error: error.message });
        throw error;
    }
}, { connection: redisConnection });

worker.on('failed', (job, err) => {
    console.log(`${job?.id} has failed with ${err.message}`);
});

export default worker;
