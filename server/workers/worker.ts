import { Worker } from 'bullmq';
import { redisConnection, QUEUE_NAMES, isRedisAvailable } from './queues/queueManager.js';
import { processRenderJob } from './processors/renderProcessor.js';
import { processVideoJob } from './processors/videoProcessor.js';
import { processAudioJob } from './processors/audioProcessor.js';
import { processGraphJob } from './processors/graphProcessor.js';
import { processFlowJob } from './processors/flowProcessor.js';

let workers: any[] = [];

export const startWorkers = async () => {
    try {
        const available = await isRedisAvailable();
        if (!available) {
            console.log('ℹ️ [Workers] Redis offline - skipping BullMQ background workers.');
            return [];
        }

        console.log('👷 [Workers] Initializing BullMQ background workers...');

        const renderWorker = new Worker(QUEUE_NAMES.RENDER, processRenderJob, {
            connection: redisConnection,
            concurrency: Number(process.env.RENDER_CONCURRENCY) || 2
        });

        const videoWorker = new Worker(QUEUE_NAMES.VIDEO, processVideoJob, {
            connection: redisConnection,
            concurrency: Number(process.env.VIDEO_CONCURRENCY) || 2
        });

        const audioWorker = new Worker(QUEUE_NAMES.AUDIO, processAudioJob, {
            connection: redisConnection,
            concurrency: Number(process.env.AUDIO_CONCURRENCY) || 4
        });

        const agentWorker = new Worker(QUEUE_NAMES.AGENT, processGraphJob, {
            connection: redisConnection,
            concurrency: Number(process.env.AGENT_CONCURRENCY) || 2
        });

        const flowWorker = new Worker(QUEUE_NAMES.FLOW, processFlowJob, {
            connection: redisConnection,
            concurrency: Number(process.env.FLOW_CONCURRENCY) || 2
        });

        workers = [renderWorker, videoWorker, audioWorker, agentWorker, flowWorker];

        workers.forEach(w => {
            w.on('completed', (job: any) => {
                console.log(`✅ [Worker:${w.name}] Job ${job.id} completed successfully.`);
            });
            w.on('failed', (job: any, err: any) => {
                console.error(`❌ [Worker:${w.name}] Job ${job?.id} failed with error:`, err?.message);
            });
            w.on('error', (err: any) => {
                console.warn(`⚠️ [Worker:${w.name}] Worker connection warning:`, err?.message);
            });
        });

        console.log('🚀 [Workers] Background workers listening on all queues');
        return workers;
    } catch (err: any) {
        console.warn('⚠️ [Workers] Failed to start BullMQ workers:', err.message);
        return [];
    }
};

export const stopWorkers = async () => {
    console.log('🛑 [Workers] Closing BullMQ workers...');
    await Promise.all(workers.map(w => w.close()));
    console.log('✅ [Workers] All workers closed cleanly.');
};

// Auto-start if invoked directly via CLI (e.g. `node server/workers/worker.js`)
if (process.argv[1] && process.argv[1].endsWith('worker.js')) {
    startWorkers();
}
