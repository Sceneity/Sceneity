/**
 * Capability Hierarchy and Access Evaluation - Sceneity / Intellstudio
 */

export const CAPABILITY_RANKS = {
    trial: 1,
    basic: 2,
    standard: 3,
    hd: 4,
    pro: 4,
    advanced: 5,
    premium: 6,
    cinematic: 7
};

export const TIER_DEFAULT_CAPABILITIES = {
    free: {
        chat: 'basic',
        image: 'standard',
        video: 'trial',
        audio: 'basic',
        music: 'basic'
    },
    basic: {
        chat: 'standard',
        image: 'standard',
        video: 'standard',
        audio: 'standard',
        music: 'standard'
    },
    pro: {
        chat: 'advanced',
        image: 'pro',
        video: 'pro',
        audio: 'hd',
        music: 'pro'
    },
    power: {
        chat: 'premium',
        image: 'premium',
        video: 'cinematic',
        audio: 'premium',
        music: 'premium'
    },
    admin: {
        chat: 'premium',
        image: 'premium',
        video: 'cinematic',
        audio: 'premium',
        music: 'premium'
    }
};

/**
 * Check if a user's capability rank is equal or greater than required
 */
export function hasCapability(userCapability: any, requiredCapability: any) {
    const ranks = CAPABILITY_RANKS as Record<string, number>;
    const userRank = ranks[(userCapability || '').toLowerCase()] || 0;
    const reqRank = ranks[(requiredCapability || '').toLowerCase()] || 0;
    return userRank >= reqRank;
}

/**
 * Check if a subscription tier is eligible for a required capability in a modality
 */
export function isTierEligible(tier: any, modality: any, requiredCapability: any) {
    const normTier = (tier || 'free').toLowerCase();
    if (normTier === 'admin') return true;

    const tierCaps = ((TIER_DEFAULT_CAPABILITIES as Record<string, any>)[normTier] || TIER_DEFAULT_CAPABILITIES.free) as Record<string, string>;
    const userCap = tierCaps[modality] || 'basic';
    return hasCapability(userCap, requiredCapability);
}

export default {
    CAPABILITY_RANKS,
    TIER_DEFAULT_CAPABILITIES,
    hasCapability,
    isTierEligible
};
