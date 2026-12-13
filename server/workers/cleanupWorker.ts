import { Worker } from 'bullmq';
import Redis from 'ioredis';
// import { Pool } from 'pg'; // If raw pg is used
import fs from 'fs';

const redisConnection = new (Redis as any)(process.env.REDIS_URL || 'redis://127.0.0.1:6379', {
    maxRetriesPerRequest: null,
});

const worker = new Worker('cleanup', async (job) => {
    // Logic to clean up stuck jobs or temporary files
    // E.g., deleting failed local files or resetting stuck jobs in DB
    console.log(`[CleanupWorker] Running cleanup...`);
}, { connection: redisConnection });

export default worker;
