import { Queue } from 'bullmq';
import IORedis from 'ioredis';
import { EventEmitter } from 'events';

const REDIS_HOST = process.env.REDIS_HOST || '127.0.0.1';
const REDIS_PORT = process.env.REDIS_PORT || 6379;

// Create a redis client with aggressive failure detection
const connection = new (IORedis as any)({
    host: REDIS_HOST,
    port: REDIS_PORT,
    maxRetriesPerRequest: null,
    enableReadyCheck: false,
    retryStrategy: (times: any) => {
        if (times > 1) return null; // Only try once, then fail to fallback
        return 50;
    }
});

let renderQueue;
let isRedisAvailable = true;

class MockQueue extends EventEmitter {
  jobs: any;
  progress: any;
    constructor() {
        super();
        this.jobs = [];
    }
    async add(name: any, data: any) {
        const job = { 
            id: 'mock-' + Date.now(), 
            name, 
            data, 
            progress: 0,
            updateProgress: (p: any) => { this.progress = p; },
            getState: async () => 'completed',
            remove: async () => {}
        };
        this.jobs.push(job);
        console.log('📝 Added job to Mock Queue:', job.id);
        setTimeout(() => this.emit('job-added', job), 100);
        return job;
    }
    async getJob(id: any) {
        return this.jobs.find((j: any) => j.id === id);
    }
}

const mockQueue = new MockQueue();

// Initialize the queue. If Redis fails, BullMQ will throw eventually, 
// so we catch it and switch to mock.
try {
    renderQueue = new Queue('video-render', { 
        connection,
        defaultJobOptions: {
            removeOnComplete: true,
            attempts: 1
        }
    });

    renderQueue.on('error', (err) => {
        if (isRedisAvailable) {
            console.warn('⚠️ BullMQ Queue connection error. Video rendering will use fallback.');
        }
    });

    // Listen for connection errors on the underlying redis client
    connection.on('error', (err: any) => {
        if (isRedisAvailable) {
            console.warn('⚠️ Redis is unavailable at ' + REDIS_HOST + ':' + REDIS_PORT);
            console.warn('⚠️ Switching to In-Memory Mock Queue (rendering will be slower and not persistent).');
            isRedisAvailable = false;
            renderQueue = mockQueue;
            // Attempt to close to stop spam, but catch errors
            try { connection.quit(); } catch(e) {}
        }
    });
} catch (e) {
    if (isRedisAvailable) {
        console.warn('⚠️ BullMQ initialization failed. Using Mock Queue.');
        isRedisAvailable = false;
    }
    renderQueue = mockQueue;
}

export { renderQueue, mockQueue, isRedisAvailable, connection };
