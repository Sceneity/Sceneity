import { Worker } from 'bullmq';
import { redisConnection, QUEUE_NAMES } from '../../../workers/queues/queueManager.js';
import { processFlowJob } from '../../../workers/processors/flowProcessor.js';

let flowWorkerInstance: any = null;
let _isHealthy = false;

export const startFlowWorker = () => {
    if (flowWorkerInstance) return flowWorkerInstance;

    try {
        console.log('⚡ [FlowWorker] Initializing dedicated BullMQ Flow Worker...');
        flowWorkerInstance = new Worker(QUEUE_NAMES.FLOW, processFlowJob, {
            connection: redisConnection,
            concurrency: Number(process.env.FLOW_CONCURRENCY) || 4,
            stalledInterval: 30_000, // Check for stalled jobs every 30s
            maxStalledCount: 2       // Allow 2 stall checks before marking failed
        });

        flowWorkerInstance.on('completed', (job: any) => {
            console.log(`✅ [FlowWorker] Run ${job.data?.flowRunId || job.id} completed successfully.`);
        });

        flowWorkerInstance.on('failed', (job: any, err: any) => {
            console.error(`❌ [FlowWorker] Run ${job?.data?.flowRunId || job?.id} failed:`, err?.message);
        });

        flowWorkerInstance.on('stalled', (jobId: any) => {
            console.warn(`⏸️ [FlowWorker] Job ${jobId} stalled — will be automatically retried or marked failed.`);
        });

        flowWorkerInstance.on('error', (err: any) => {
            _isHealthy = false;
            if (err?.message?.includes('ECONNREFUSED') || err?.message?.includes('ENOTFOUND')) {
                console.warn(`⚠️ [FlowWorker] Redis unavailable — worker will retry when connection is restored. Error: ${err.message}`);
            } else {
                console.warn(`⚠️ [FlowWorker] Worker error:`, err?.message);
            }
        });

        flowWorkerInstance.on('ready', () => {
            _isHealthy = true;
            console.log('🚀 [FlowWorker] Dedicated Flow Worker active and listening.');
        });

        _isHealthy = true;
        console.log('🚀 [FlowWorker] Dedicated Flow Worker active and listening.');
        return flowWorkerInstance;
    } catch (err: any) {
        _isHealthy = false;
        console.warn('⚠️ [FlowWorker] Failed to initialize worker (Redis may be unavailable):', err.message);
        console.warn('   ↳ Flow execution will fall back to in-process mode.');
        return null;
    }
};

/**
 * Health check for the flow worker — used by monitoring endpoints.
 */
export const isFlowWorkerHealthy = () => {
    if (!flowWorkerInstance) return false;
    return _isHealthy && !flowWorkerInstance.closing;
};

export default startFlowWorker;
