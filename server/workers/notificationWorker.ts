import { Worker } from 'bullmq';
import Redis from 'ioredis';
import { getIo } from '../socket/index.js';

const redisConnection = new (Redis as any)(process.env.REDIS_URL || 'redis://127.0.0.1:6379', {
    maxRetriesPerRequest: null,
});

const worker = new Worker('notification', async (job) => {
    const { userId, songId, status, error, finalUrl, finalWaveUrl } = job.data;
    
    // In a real app, you might save this status change to the DB here as well
    // to keep a history of events for the user.

    console.log(`[NotificationWorker] Sending status to user ${userId}: ${status}`);

    const io = getIo();
    if (io) {
        // Broadcast to a specific user's room
        io.to(userId).emit('generation-status', {
            songId,
            status,
            error,
            finalUrl,
            finalWaveUrl,
            timestamp: Date.now()
        });
    }

}, { connection: redisConnection });

export default worker;
