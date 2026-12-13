import { Queue } from 'bullmq';
import Redis from 'ioredis';

const redisUrl = process.env.REDIS_URL || 'redis://127.0.0.1:6379';
const redisConnection = new (Redis as any)(redisUrl, {
    maxRetriesPerRequest: null,
    enableReadyCheck: false,
    retryStrategy: (times: any) => {
        if (times > 3) return null;
        return Math.min(times * 200, 2000);
    }
});

redisConnection.on('error', (err: any) => {
    // Avoid crashing if Redis is offline in development
    if (err.code === 'ECONNREFUSED') return;
    console.warn('[Queue Redis] Warning:', err.message);
});

export const imageGenerationQueue = new Queue('image-generation', { connection: redisConnection });
export const videoGenerationQueue = new Queue('video-generation', { connection: redisConnection });
export const audioGenerationQueue = new Queue('audio-generation', { connection: redisConnection });

export const musicQueue = new Queue('music-generation', { connection: redisConnection });
export const audioQueue = new Queue('audio-processing', { connection: redisConnection });
export const notificationQueue = new Queue('notification', { connection: redisConnection });
export const cleanupQueue = new Queue('cleanup', { connection: redisConnection });

[imageGenerationQueue, videoGenerationQueue, audioGenerationQueue, musicQueue, audioQueue, notificationQueue, cleanupQueue].forEach(q => {
    q.on('error', (err: any) => {
        if (err?.code === 'ECONNREFUSED') return;
        console.warn(`[Queue ${q.name}] Warning:`, err.message);
    });
});
