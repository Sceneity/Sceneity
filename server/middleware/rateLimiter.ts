import rateLimit, { MemoryStore } from 'express-rate-limit';
import { RedisStore } from 'rate-limit-redis';
import Redis from 'ioredis';

const redisClient = new (Redis as any)(process.env.REDIS_URL || 'redis://127.0.0.1:6379', {
    maxRetriesPerRequest: null,
    enableReadyCheck: false,
    enableOfflineQueue: false,
    retryStrategy: () => null // don't loop endlessly if redis is offline
});

redisClient.on('error', () => {
    // suppress unhandled error event
});

class ResilientStore {
  redisClient: any;
  memoryStore: any;
  redisStore: any;
    constructor(redis: any, prefix = 'rl:api:') {
        this.redisClient = redis;
        this.memoryStore = new MemoryStore();
        this.redisStore = null;
        try {
            this.redisStore = new RedisStore({
                sendCommand: (...args: any[]) => {
                    if (!this.redisClient || (this.redisClient.status !== 'ready' && this.redisClient.status !== 'connect')) {
                        return Promise.reject(new Error('Redis not ready'));
                    }
                    return this.redisClient.call(...args);
                },
                prefix,
            });
        } catch (e) {}
    }

    init(options: any) {
        if (this.memoryStore.init) this.memoryStore.init(options);
        if (this.redisStore && typeof this.redisStore.init === 'function') {
            try { 
                const p = this.redisStore.init(options);
                if (p && typeof p.catch === 'function') p.catch(() => {});
            } catch (e) {}
        }
    }

    async increment(key: any) {
        if (this.redisClient && (this.redisClient.status === 'ready' || this.redisClient.status === 'connect') && this.redisStore) {
            try {
                return await this.redisStore.increment(key);
            } catch (err) {}
        }
        return await this.memoryStore.increment(key);
    }

    async decrement(key: any) {
        if (this.redisClient && (this.redisClient.status === 'ready' || this.redisClient.status === 'connect') && this.redisStore) {
            try {
                return await this.redisStore.decrement(key);
            } catch (err) {}
        }
        if (typeof this.memoryStore.decrement === 'function') {
            return await this.memoryStore.decrement(key);
        }
    }

    async resetKey(key: any) {
        if (this.redisClient && (this.redisClient.status === 'ready' || this.redisClient.status === 'connect') && this.redisStore) {
            try {
                return await this.redisStore.resetKey(key);
            } catch (err) {}
        }
        return await this.memoryStore.resetKey(key);
    }
}

// Standard rate limiter for most API endpoints
export const apiLimiter = rateLimit({
    store: new ResilientStore(redisClient, 'rl:api:'),
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 100, // Limit each IP to 100 requests per window
    standardHeaders: true,
    legacyHeaders: false,
    message: 'Too many requests from this IP, please try again after 15 minutes',
});

// Stricter rate limiter for music generation endpoints
export const generationLimiter = rateLimit({
    store: new ResilientStore(redisClient, 'rl:gen_music:'),
    windowMs: 60 * 60 * 1000, // 1 hour
    max: 20, // Limit each IP to 20 generations per hour
    standardHeaders: true,
    legacyHeaders: false,
    message: 'You have exceeded the generation limit. Please try again later.',
});
