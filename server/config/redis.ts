import Redis from 'ioredis';

const REDIS_HOST = process.env.REDIS_HOST || '127.0.0.1';
const REDIS_PORT = process.env.REDIS_PORT || 6379;
const REDIS_URL = process.env.REDIS_URL;

// If REDIS_URL is provided, use it, else fallback to host/port
const redisConfig = REDIS_URL ? REDIS_URL : {
    host: REDIS_HOST,
    port: REDIS_PORT,
    maxRetriesPerRequest: null,
    enableReadyCheck: false,
    enableOfflineQueue: false,
    retryStrategy: (times: any) => {
        if (times > 3) {
            console.warn(`[Redis] Max retries reached, running in offline fallback mode...`);
            return null; // Stop retrying after 3 attempts
        }
        return Math.min(times * 100, 3000);
    }
};

const redis = new (Redis as any)(redisConfig);

let errorLogged = false;
redis.on('error', (err: any) => {
    if (!errorLogged) {
        console.warn('[Redis] Connection offline, running in in-memory/direct fallback mode:', err.message);
        errorLogged = true;
    }
});

redis.on('connect', () => {
    console.log(`[Redis] Connected successfully to ${REDIS_URL ? 'Redis URL' : `${REDIS_HOST}:${REDIS_PORT}`}`);
});

export const getCache = async (key: any) => {
    try {
        const val = await redis.get(key);
        return val ? JSON.parse(val) : null;
    } catch (err: any) {
        console.error(`[Redis] getCache error for key ${key}:`, err.message);
        return null;
    }
};

export const setCache = async (key: any, value: any, expirySeconds = 3600) => {
    try {
        const val = JSON.stringify(value);
        if (expirySeconds) {
            await redis.set(key, val, 'EX', expirySeconds);
        } else {
            await redis.set(key, val);
        }
    } catch (err: any) {
        console.error(`[Redis] setCache error for key ${key}:`, err.message);
    }
};

export const invalidateCache = async (key: any) => {
    try {
        await redis.del(key);
    } catch (err: any) {
        console.error(`[Redis] invalidateCache error for key ${key}:`, err.message);
    }
};

export default redis;
