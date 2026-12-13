/**
 * Tier Limits and Concurrency Rules - Sceneity / Intellstudio
 */

export const TIER_LIMITS = {
    free: {
        imageResolution: '1024',
        videoDuration: 5,
        concurrentJobs: 1,
        maxTokens: 4000,
        storageGB: 0.5,
        maxFileSizeMB: 5,
        messagesPerDay: 20
    },
    basic: {
        imageResolution: '2048',
        videoDuration: 10,
        concurrentJobs: 2,
        maxTokens: 32000,
        storageGB: 25,
        maxFileSizeMB: 100,
        messagesPerMonth: 500
    },
    pro: {
        imageResolution: '4096',
        videoDuration: 15,
        concurrentJobs: 4,
        maxTokens: 64000,
        storageGB: 50,
        maxFileSizeMB: 200,
        messagesPerMonth: 2000
    },
    power: {
        imageResolution: '4096',
        videoDuration: 30,
        concurrentJobs: 8,
        maxTokens: 128000,
        storageGB: 100,
        maxFileSizeMB: 500,
        messagesPerMonth: 5000
    },
    admin: {
        imageResolution: '4096',
        videoDuration: 60,
        concurrentJobs: 20,
        maxTokens: 200000,
        storageGB: 500,
        maxFileSizeMB: 1000,
        messagesPerMonth: 100000
    }
};

/**
 * Validate requested task parameters against user's tier limits
 */
export function validateTierLimits(tier: any, task: any, options: Record<string, any> = {}) {
    const normTier = (tier || 'free').toLowerCase();
    const limits = (TIER_LIMITS as Record<string, any>)[normTier] || TIER_LIMITS.free;

    if (task === 'video' || task === 'text-to-video' || task === 'image-to-video') {
        const duration = Number(options.duration || 5);
        if (duration > limits.videoDuration) {
            return {
                valid: false,
                error: `Video duration of ${duration}s exceeds your ${normTier} plan limit of ${limits.videoDuration}s.`
            };
        }
    }

    return { valid: true, limits };
}

export default {
    TIER_LIMITS,
    validateTierLimits
};
