import rateLimit, { MemoryStore } from 'express-rate-limit';
import RedisStore from 'rate-limit-redis';
import redisClient from '../config/redis.js';

/**
 * Resilient Store that delegates to Redis when connected and healthy,
 * but transparently falls back to an in-memory store if Redis is closed,
 * offline, or encounters a socket connection error.
 * Prevents 500 crashes on AI generation routes when Redis is unavailable.
 */
class ResilientStore {
  redisClient: any;
  memoryStore: any;
  redisStore: any;
    constructor(redis: any, prefix = 'rl:gen:') {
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
        } catch (e: any) {
            console.warn('[RateLimiter] RedisStore initialization skipped:', e.message);
        }
    }

    init(options: any) {
        if (this.memoryStore.init) {
            this.memoryStore.init(options);
        }
        if (this.redisStore && typeof this.redisStore.init === 'function') {
            try {
                const initPromise = this.redisStore.init(options);
                if (initPromise && typeof initPromise.catch === 'function') {
                    initPromise.catch(() => {
                        // Suppress unhandled rejection when Redis is offline
                    });
                }
            } catch (e) {
                // Ignore initialization failures in offline redis
            }
        }
    }

    async increment(key: any) {
        if (this.redisClient && (this.redisClient.status === 'ready' || this.redisClient.status === 'connect') && this.redisStore) {
            try {
                return await this.redisStore.increment(key);
            } catch (err: any) {
                console.warn('[RateLimiter] Redis increment error, falling back to memory store:', err.message);
            }
        }
        return await this.memoryStore.increment(key);
    }

    async decrement(key: any) {
        if (this.redisClient && (this.redisClient.status === 'ready' || this.redisClient.status === 'connect') && this.redisStore) {
            try {
                return await this.redisStore.decrement(key);
            } catch (err) {
                // fallback quietly
            }
        }
        if (typeof this.memoryStore.decrement === 'function') {
            return await this.memoryStore.decrement(key);
        }
    }

    async resetKey(key: any) {
        if (this.redisClient && (this.redisClient.status === 'ready' || this.redisClient.status === 'connect') && this.redisStore) {
            try {
                return await this.redisStore.resetKey(key);
            } catch (err) {
                // fallback quietly
            }
        }
        return await this.memoryStore.resetKey(key);
    }
}

/**
 * Creates a rate limiter middleware for AI generation endpoints
 * @param {number} maxRequests - Max requests per window
 * @param {number} windowMinutes - Window length in minutes
 */
export const createGenerationLimiter = (maxRequests = 20, windowMinutes = 1) => {
    const store = new ResilientStore(redisClient, 'rl:gen:');

    return rateLimit({
        windowMs: windowMinutes * 60 * 1000,
        max: maxRequests,
        standardHeaders: true,
        legacyHeaders: false,
        store,
        keyGenerator: (req: any) => {
            // Rate limit by User ID if logged in, otherwise by IP
            if (req.user && req.user.id) {
                return `gen-ratelimit-user-${req.user.id}`;
            }
            // Fallback to IP (useful for guest/optionalAuth routes)
            const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress;
            return `gen-ratelimit-ip-${ip}`;
        },
        handler: (req: any, res: any) => {
            res.status(429).json({
                error: 'Too many requests',
                message: `You have exceeded your ${maxRequests} requests per ${windowMinutes} minute limit. Please try again later.`,
                retryAfter: Math.ceil(windowMinutes * 60)
            });
        },
    });
};

// Default generic generation limiter (20 req / min)
export const generationLimiter = createGenerationLimiter(20, 1);
export default generationLimiter;
