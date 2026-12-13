/**
 * Provider Cost Calculation & Margin Management - Sceneity / Intellstudio
 */

export const PROVIDER_UNIT_COSTS = {
    // Fal.ai
    'fal': {
        'flux-schnell': 0.003,
        'flux-dev': 0.025,
        'flux-pro': 0.05,
        'flux-2-pro': 0.06
    },
    // OpenAI
    'openai': {
        'gpt-4o-mini': 0.00015,
        'gpt-4o': 0.005,
        'gpt-image': 0.04
    },
    // Gemini
    'gemini': {
        'gemini-flash-lite': 0.000075,
        'gemini-2.5-flash': 0.00015,
        'gemini-pro': 0.00125
    },
    // Stability
    'stability': {
        'sdxl': 0.018,
        'sdxl-turbo': 0.01
    },
    // Video
    'minimax': { 'minimax': 0.10 },
    'wan': { 'wan-2.1': 0.15 },
    'kling': { 'kling-standard': 0.20, 'kling-pro': 0.35 },
    'googleveo': { 'veo': 0.40 },
    'runway': { 'runway': 0.40 },
    'pika': { 'pika-2.0': 0.20 },
    'luma': { 'luma-ray-2': 0.30 },

    // Image enhancements & vector
    'recraft': { 'recraft-v3': 0.04 },
    'topaz': { 'topaz-enhance': 0.05 },

    // Audio & Sound
    'elevenlabs': { 'elevenlabs': 0.03 },
    'suno': { 'suno': 0.15 },
    'deepgram': { 'deepgram-aura': 0.015, 'deepgram-nova': 0.005 },
    'cartesia': { 'cartesia-sonic': 0.02 },
    'google-lyria': { 'google-lyria': 0.12 },
    'ambience-foley': { 'ambience-engine': 0.02, 'foley-engine': 0.02 }
};

/**
 * Estimate actual provider cost in USD
 */
export function estimateProviderCostUsd(provider: any, model: any, units = 1) {
    const providerCosts = (PROVIDER_UNIT_COSTS as Record<string, Record<string, number>>)[provider?.toLowerCase()] || {};
    const unitCost = providerCosts[model] || 0.01;
    return Number((unitCost * units).toFixed(6));
}

export default {
    PROVIDER_UNIT_COSTS,
    estimateProviderCostUsd
};
