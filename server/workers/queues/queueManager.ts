import { Queue } from 'bullmq';
import net from 'net';
import { defaultRetryConfig, heavyRenderRetryConfig } from '../utils/retry.js';

const REDIS_HOST = process.env.REDIS_HOST || '127.0.0.1';
const REDIS_PORT = Number(process.env.REDIS_PORT) || 6379;
const REDIS_URL = process.env.REDIS_URL;

export const isRedisAvailable = async (timeoutMs = 500) => {
    if (process.env.REDIS_ENABLED === 'false') return false;
    return new Promise((resolve) => {
        const socket = net.createConnection({
            host: REDIS_HOST,
            port: REDIS_PORT,
            timeout: timeoutMs
        });
        socket.on('connect', () => {
            socket.destroy();
            resolve(true);
        });
        socket.on('timeout', () => {
            socket.destroy();
            resolve(false);
        });
        socket.on('error', () => {
            socket.destroy();
            resolve(false);
        });
    });
};

export const redisConnection = REDIS_URL
    ? { url: REDIS_URL, maxRetriesPerRequest: null }
    : {
        host: REDIS_HOST,
        port: REDIS_PORT,
        maxRetriesPerRequest: null,
        enableReadyCheck: false,
        retryStrategy: (times: any) => {
            if (times > 2) return null;
            return Math.min(times * 200, 1000);
        }
    };

export const QUEUE_NAMES = {
    VIDEO: 'video-processing',
    AUDIO: 'audio-processing',
    RENDER: 'render-compositing',
    IMAGE: 'image-processing',
    AGENT: 'agent-workflow',
    FLOW: 'flow-execution'
};

let queues: any = null;

export const initQueues = async () => {
    if (queues) return queues;

    const available = await isRedisAvailable();
    if (!available) {
        console.log(`ℹ️ [QueueManager] Redis offline on ${REDIS_HOST}:${REDIS_PORT} - BullMQ workers disabled, direct mode active.`);
        queues = {};
        return queues;
    }

    try {
        const videoQueue = new Queue(QUEUE_NAMES.VIDEO, {
            connection: redisConnection,
            defaultJobOptions: heavyRenderRetryConfig
        });

        const audioQueue = new Queue(QUEUE_NAMES.AUDIO, {
            connection: redisConnection,
            defaultJobOptions: defaultRetryConfig
        });

        const renderQueue = new Queue(QUEUE_NAMES.RENDER, {
            connection: redisConnection,
            defaultJobOptions: heavyRenderRetryConfig
        });

        const imageQueue = new Queue(QUEUE_NAMES.IMAGE, {
            connection: redisConnection,
            defaultJobOptions: defaultRetryConfig
        });

        const agentQueue = new Queue(QUEUE_NAMES.AGENT, {
            connection: redisConnection,
            defaultJobOptions: defaultRetryConfig
        });

        const flowQueue = new Queue(QUEUE_NAMES.FLOW, {
            connection: redisConnection,
            defaultJobOptions: defaultRetryConfig
        });

        queues = {
            [QUEUE_NAMES.VIDEO]: videoQueue,
            [QUEUE_NAMES.AUDIO]: audioQueue,
            [QUEUE_NAMES.RENDER]: renderQueue,
            [QUEUE_NAMES.IMAGE]: imageQueue,
            [QUEUE_NAMES.AGENT]: agentQueue,
            [QUEUE_NAMES.FLOW]: flowQueue
        };

        // Attach error listeners to prevent unhandled connection errors from crashing the process
        Object.entries(queues).forEach(([_name, q]: [string, any]) => {
            q.on('error', (_err: any) => {
                // suppress noisy redis offline crashes
            });
        });

        console.log('⚡ [QueueManager] BullMQ queues initialized successfully');
        return queues;
    } catch (err: any) {
        console.warn('⚠️ [QueueManager] Could not initialize BullMQ queues:', err.message);
        return {};
    }
};

export const getQueue = (queueName: any) => {
    if (!queues) initQueues();
    return queues ? queues[queueName] : null;
};

/**
 * Dispatch job to specified queue with automatic lifecycle tracking
 */
export const dispatchJob = async (queueName: any, jobName: any, data: any, customOptions: Record<string, any> = {}) => {
    const queue = getQueue(queueName);
    if (!queue) {
        throw new Error(`Queue '${queueName}' is not initialized or Redis is unreachable.`);
    }

    const job = await queue.add(jobName, data, {
        jobId: data.jobId || undefined,
        ...customOptions
    });

    console.log(`📥 [QueueManager] Job '${jobName}' queued with ID: ${job.id} on queue '${queueName}'`);
    return job;
};
