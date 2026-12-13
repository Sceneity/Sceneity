/**
 * Standard retry strategies for BullMQ queues
 */
export const defaultRetryConfig = {
    attempts: 3,
    backoff: {
        type: 'exponential',
        delay: 2000 // 2s, 4s, 8s
    },
    removeOnComplete: {
        age: 3600 * 24, // keep completed jobs for 24 hours
        count: 500
    },
    removeOnFail: {
        age: 3600 * 48, // keep failed jobs for 48 hours for debugging
        count: 1000
    }
};

export const heavyRenderRetryConfig = {
    attempts: 2,
    backoff: {
        type: 'fixed',
        delay: 5000
    },
    removeOnComplete: {
        age: 3600 * 12,
        count: 200
    },
    removeOnFail: {
        age: 3600 * 24,
        count: 500
    }
};
