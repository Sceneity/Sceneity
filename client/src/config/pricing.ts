/**
 * Client-side Pricing Configuration
 * Sceneity Subscription Tiers + Credit Add-ons
 * Updated: February 2026
 * 
 * Pricing: Free ($0), Basic ($8), Pro ($18), Power ($35)
 * Free: GPT-4o mini, Claude 3 Haiku, 50 credits/day, 2 images/day (SDXL)
 */

export const PRICING_TIERS = {
    FREE: {
        id: 'free',
        name: 'Free',
        description: 'Get started with AI',
        price: 0,
        priceYearly: 0,
        credits: 100,
        color: '#6b7280',
        popular: false,
        internal: true,
        capabilities: {
            chat: 'basic',
            image: 'standard',
            video: 'trial',
            audio: 'basic',
            music: 'basic',
            threeD: 'basic'
        },
        features: [
            '100 daily credits (Resets daily)',
            'Chat — DeepSeek V4 Flash & Gemini Flash Lite',
            'Image — FLUX Schnell',
            'Video — MiniMax Trial',
            'Flow Studio — Visual DAG canvas (Trial)',
            'Video Editor — Basic timeline editing',
            'Audio — Basic Text-to-Speech'
        ],
        aiModels: ['DeepSeek V4 Flash', 'Gemini Flash Lite', 'DeepSeek Chat'],
        imageModels: ['FLUX Schnell', 'FLUX.2 Pro'],
        imageCredits: 5
    },
    BASIC: {
        id: 'basic',
        name: 'Basic',
        description: 'For personal projects',
        price: 9,
        priceYearly: 84,
        credits: 2000,
        color: '#3b82f6',
        popular: false,
        badge: null,
        capabilities: {
            chat: 'standard',
            image: 'standard',
            video: 'standard',
            audio: 'standard',
            music: 'standard',
            threeD: 'standard'
        },
        features: [
            '2,000 Monthly Credits',
            'Chat — GPT-5 Nano, Gemini 2.5 Flash',
            'Coding — DeepSeek V3',
            'Image — FLUX Dev + SDXL',
            'Video — Wan 2.1 Standard Video',
            'Flow Studio — Unlimited pipelines & DAG execution',
            'AI Video Editor — Subtitles & Voiceover',
            'Audio — Voice & Music Models',
            'No watermark • Faster generations'
        ],
        featuresYearly: [
            '24,000 Yearly Credits (Save $24/yr)',
            'Chat — GPT-5 Nano, Gemini 2.5 Flash',
            'Coding — DeepSeek V3',
            'Image — FLUX Dev + SDXL',
            'Video — Wan 2.1 Standard Video',
            'Flow Studio — Unlimited pipelines & DAG execution',
            'AI Video Editor — Subtitles & Voiceover',
            'Audio — Voice & Music Models',
            'No watermark • Faster generations'
        ],
        imageCredits: 300
    },
    PRO: {
        id: 'pro',
        name: 'Pro',
        description: 'For professional work',
        price: 20,
        priceYearly: 192,
        credits: 5000,
        color: '#8b5cf6',
        popular: true,
        badge: 'Most Popular',
        capabilities: {
            chat: 'advanced',
            image: 'pro',
            video: 'pro',
            audio: 'hd',
            music: 'pro',
            threeD: 'pro'
        },
        features: [
            '5,000 Monthly Credits',
            'Chat — Claude Sonnet, Gemini Pro',
            'Coding — Claude Sonnet',
            'Image — FLUX Pro & Higher Resolution',
            'Video — Kling Standard (1080p)',
            'Flow Studio — Advanced nodes & automation',
            'Storyboard Studio — Multi-scene script-to-video',
            'AI Video Editor — Full AI Suite (Talking Head, Director)',
            'Audio — ElevenLabs HD Voice & Music Pro',
            'Commercial license • Priority queue'
        ],
        featuresYearly: [
            '60,000 Yearly Credits (Save $48/yr)',
            'Chat — Claude Sonnet, Gemini Pro',
            'Coding — Claude Sonnet',
            'Image — FLUX Pro & Higher Resolution',
            'Video — Kling Standard (1080p)',
            'Flow Studio — Advanced nodes & automation',
            'Storyboard Studio — Multi-scene script-to-video',
            'AI Video Editor — Full AI Suite (Talking Head, Director)',
            'Audio — ElevenLabs HD Voice & Music Pro',
            'Commercial license • Priority queue'
        ],
        imageCredits: 800
    },
    POWER: {
        id: 'power',
        name: 'Power',
        description: 'Unlimited AI power',
        price: 40,
        priceYearly: 384,
        credits: 10000,
        color: '#f59e0b',
        popular: false,
        badge: 'Best Value',
        capabilities: {
            chat: 'premium',
            image: 'premium',
            video: 'cinematic',
            audio: 'premium',
            music: 'premium',
            threeD: 'premium'
        },
        features: [
            '10,000 Monthly Credits',
            'Chat — GPT-5.5 & Claude Opus',
            'Coding — GPT-5.5 + Claude Opus',
            'Image — GPT Image & Premium Editing',
            'Video — Veo + Kling Pro (4K HDR)',
            'Flow Studio & Storyboard — Max concurrency & priority',
            'AI Video Editor — 4K HDR export & complete AI suite',
            'Audio — ElevenLabs Premium & Dubbing',
            'All premium APIs • Priority queue'
        ],
        featuresYearly: [
            '120,000 Yearly Credits (Save $96/yr)',
            'Chat — GPT-5.5 & Claude Opus',
            'Coding — GPT-5.5 + Claude Opus',
            'Image — GPT Image & Premium Editing',
            'Video — Veo + Kling Pro (4K HDR)',
            'Flow Studio & Storyboard — Max concurrency & priority',
            'AI Video Editor — 4K HDR export & complete AI suite',
            'Audio — ElevenLabs Premium & Dubbing',
            'All premium APIs • Priority queue'
        ],
        imageCredits: 2000,
        creditAddons: true
    }
};

// CREDIT ADD-ON PACKAGES (for Power tier users)
// ═══════════════════════════════════════════════════════════════════════════════

export const CREDIT_ADDONS = [
    { id: 'addon_1000', credits: 1000, price: 5, label: '+1,000 Credits', perCredit: 0.005 },
    { id: 'addon_2000', credits: 2000, price: 9, label: '+2,000 Credits', perCredit: 0.0045 },
    { id: 'addon_3000', credits: 3000, price: 12, label: '+3,000 Credits', perCredit: 0.004 },
    { id: 'addon_5000', credits: 5000, price: 20, label: '+5,000 Credits', perCredit: 0.004, popular: true },
    { id: 'addon_10000', credits: 10000, price: 40, label: '+10,000 Credits', perCredit: 0.004 },
    { id: 'addon_custom', credits: 0, price: 0, label: 'Custom Credits', custom: true }
];

// ═══════════════════════════════════════════════════════════════════════════════
// IMAGE GENERATION PACKAGES (Separate from credits)
// ═══════════════════════════════════════════════════════════════════════════════

export const IMAGE_PACKAGES = [
    { id: 'img_10', amount: 10, price: 5, label: '10 Images', popular: false },
    { id: 'img_25', amount: 25, price: 10, label: '25 Images', popular: false },
    { id: 'img_50', amount: 50, price: 18, label: '50 Images', popular: true },
    { id: 'img_100', amount: 100, price: 30, label: '100 Images', popular: false }
];

export const PAYG_SERVICES = {
    CHAT_PREMIUM: {
        id: 'chat_premium',
        name: 'AI Chat (Premium)',
        description: 'Advanced AI with GPT-4, Claude & Gemini Pro',
        icon: 'Sparkles',
        color: '#8b5cf6',
        unitName: 'message',
        unitNamePlural: 'messages',
        baseCredits: 5,
        packages: [
            { id: 'chat_prm_50', amount: 50, price: 2, popular: false },
            { id: 'chat_prm_200', amount: 200, price: 5, popular: false },
            { id: 'chat_prm_500', amount: 500, price: 10, popular: true },
            { id: 'chat_prm_1500', amount: 1500, price: 25, popular: false }
        ]
    },
    IMAGE_GENERATION: {
        id: 'image_generation',
        name: 'Image Generation',
        description: 'Create stunning AI-generated images',
        icon: 'Image',
        color: '#ec4899',
        unitName: 'image',
        unitNamePlural: 'images',
        baseCredits: 25,
        packages: [
            { id: 'img_gen_25', amount: 25, price: 2, popular: false },
            { id: 'img_gen_100', amount: 100, price: 6, popular: false },
            { id: 'img_gen_300', amount: 300, price: 14, popular: true },
            { id: 'img_gen_1000', amount: 1000, price: 35, popular: false }
        ]
    },
    VIDEO_GENERATION: {
        id: 'video_generation',
        name: 'Video Generation',
        description: 'Create high-quality AI videos and animations',
        icon: 'Video',
        color: '#8b5cf6',
        unitName: 'video',
        unitNamePlural: 'videos',
        baseCredits: 50,
        packages: [
            { id: 'vid_gen_10', amount: 10, price: 3, popular: false },
            { id: 'vid_gen_30', amount: 30, price: 7, popular: false },
            { id: 'vid_gen_80', amount: 80, price: 16, popular: true },
            { id: 'vid_gen_200', amount: 200, price: 35, popular: false }
        ]
    },
    AUDIO_GENERATION: {
        id: 'audio_generation',
        name: 'Audio Studio',
        description: 'Generate high-fidelity music and sound effects',
        icon: 'Music',
        color: '#10b981',
        unitName: 'track',
        unitNamePlural: 'tracks',
        baseCredits: 25,
        packages: [
            { id: 'aud_gen_20', amount: 20, price: 2, popular: false },
            { id: 'aud_gen_60', amount: 60, price: 5, popular: false },
            { id: 'aud_gen_150', amount: 150, price: 10, popular: true },
            { id: 'aud_gen_400', amount: 400, price: 20, popular: false }
        ]
    }
};

// Legacy credit packages (kept for backward compatibility)
export const CREDIT_PACKAGES = [
    { id: 'credits_100', label: '100 Credits', amount: 100, price: 5, popular: false },
    { id: 'credits_500', label: '500 Credits', amount: 500, price: 20, popular: false },
    { id: 'credits_1000', label: '1,000 Credits', amount: 1000, price: 35, popular: true },
    { id: 'credits_5000', label: '5,000 Credits', amount: 5000, price: 150, popular: false }
];

// Detailed Credit Costs
export const CREDIT_COSTS = {
    chat: [
        { action: 'Basic Chat', credits: 1 },
        { action: 'Long Chat', credits: 2 },
        { action: 'Reasoning', credits: 5 },
        { action: 'Coding', credits: 8 }
    ],
    imageGeneration: [
        { action: 'Standard Image', credits: 15 },
        { action: 'HD Image', credits: 25 },
        { action: 'Premium HD Image', credits: 25 }
    ],
    imageEditing: [
        { action: 'Background Remove', credits: 8 },
        { action: 'Edit Image', credits: 10 },
        { action: 'Object Remove', credits: 10 },
        { action: 'Background Replace', credits: 10 },
        { action: 'Outpaint', credits: 20 },
        { action: 'AI Upscale 2x', credits: 15 },
        { action: 'AI Upscale 4x', credits: 30 }
    ],
    videoGeneration: [
        { action: '5 sec', credits: 150 },
        { action: '8 sec', credits: 250 },
        { action: '10 sec', credits: 350 },
        { action: '15 sec', credits: 500 },
        { action: '20 sec', credits: 700 }
    ],
    videoEditing: [
        { action: 'Auto Captions & Subtitles', credits: 10 },
        { action: 'AI Talking Head (Lip-Sync)', credits: 40 },
        { action: 'Script-to-Video Breakdown', credits: 15 },
        { action: 'Voiceover Synthesis', credits: 5 },
        { action: 'Sound Effects (SFX)', credits: 5 },
        { action: 'AI Director Automated Edit', credits: 10 },
        { action: 'Video-to-SFX Pipeline', credits: 12 },
        { action: 'Background Remove', credits: 30 },
        { action: 'Object Remove', credits: 30 },
        { action: 'AI Video Enhance', credits: 50 },
        { action: 'AI Upscale', credits: 50 },
        { action: 'AI Reframe', credits: 20 },
        { action: 'AI Translate', credits: 20 },
        { action: 'AI Voice Clone', credits: 50 }
    ],
    audio: [
        { action: 'Text To Speech', credits: 5 },
        { action: 'Voice Clone', credits: 50 },
        { action: 'Speech To Text', credits: 5 },
        { action: 'Audio Cleanup', credits: 10 }
    ],
    music: [
        { action: 'AI Music 30s', credits: 40 },
        { action: 'AI Music 60s', credits: 80 }
    ],
    flowStudio: [
        { action: 'Text Generation / LLM Reasoning Node', credits: 2 },
        { action: 'Image Generation Node', credits: 15 },
        { action: 'Video Animation Node', credits: 25 },
        { action: 'Text to Speech Node', credits: 5 },
        { action: 'AI Music & Song Node', credits: 40 },
        { action: '3D Mesh Generator Node', credits: 35 },
        { action: 'Image Resize & Process Node', credits: 1 },
        { action: 'Input, Router & Logic Nodes', credits: 0 }
    ],
    storyboard: [
        { action: 'Script Breakdown & Shot Planning', credits: 15 },
        { action: 'Multi-scene Scene Generation', credits: '150 - 700' }
    ]
};

// AI Models available by tier (for display)
export const AI_MODELS_BY_TIER = {
    free: [
        { name: 'Fast', description: 'Standard speed and cost', highlight: true }
    ],
    basic: [
        { name: 'Fast', description: 'Standard speed and cost' },
        { name: 'Balanced', description: 'Balanced performance', highlight: true }
    ],
    pro: [
        { name: 'Fast', description: 'Standard speed and cost' },
        { name: 'Balanced', description: 'Balanced performance' },
        { name: 'High Quality', description: 'Higher reasoning and accuracy', highlight: true }
    ],
    power: [
        { name: 'Fast', description: 'Standard speed and cost' },
        { name: 'Balanced', description: 'Balanced performance' },
        { name: 'High Quality', description: 'Higher reasoning and accuracy' },
        { name: 'Professional', description: 'Most capable model', highlight: true }
    ]
};

// Image generators available by tier
export const IMAGE_GENERATORS_BY_TIER = {
    free: [
        { name: 'FLUX.2 Pro', limit: '5 per 7 days', highlight: true }
    ],
    basic: [
        { name: 'FLUX.2 Pro', limit: '100/month', highlight: true },
        { name: 'SDXL', limit: 'Standard quality' }
    ],
    pro: [
        { name: 'FLUX.2 Pro', limit: '300/month', highlight: true },
        { name: 'SDXL Turbo', limit: 'Ultra-fast generation' },
        { name: 'Higher-resolution', limit: 'Included' }
    ],
    power: [
        { name: 'FLUX.2 Pro', limit: '750/month', highlight: true },
        { name: 'GPT Image', limit: 'OpenAI image gen', highlight: true },
        { name: 'Premium Image Editing', limit: 'Included' }
    ]
};

// Video providers by tier
export const VIDEO_PROVIDERS_BY_TIER = {
    free: [
        { name: 'Trial Video', limit: '1 low-quality/month' }
    ],
    basic: [
        { name: 'Wan 2.1', limit: '3/month', highlight: true },
        { name: 'Hailuo', limit: 'Creative videos' }
    ],
    pro: [
        { name: 'Kling Standard', limit: '10/month', highlight: true },
        { name: 'Wan 2.1 Pro', limit: 'Enhanced quality' }
    ],
    power: [
        { name: 'Kling Pro', limit: '25/month', highlight: true },
        { name: 'Veo', limit: 'Google premium', highlight: true },
        { name: 'Premium Video', limit: 'Included' }
    ]
};

// Audio providers by tier
export const AUDIO_PROVIDERS_BY_TIER = {
    free: [
        { name: 'Basic TTS', limit: 'Limited' }
    ],
    basic: [
        { name: 'Basic TTS', limit: '15/month' },
        { name: 'Basic Music', limit: 'Standard quality' }
    ],
    pro: [
        { name: 'Pro Voice Models', limit: '40/month', highlight: true },
        { name: 'Pro Music', limit: 'More generations' }
    ],
    power: [
        { name: 'ElevenLabs-quality Voices', limit: '100/month', highlight: true },
        { name: 'Premium Music Models', limit: 'Included', highlight: true }
    ]
};



// Helper functions
export function getServiceById(serviceId: string) {
    return Object.values(PAYG_SERVICES).find(s => s.id === serviceId) || null;
}

export function getPackageById(packageId: string) {
    for (const service of Object.values(PAYG_SERVICES)) {
        const pkg = service.packages?.find(p => p.id === packageId);
        if (pkg) {
            return { ...pkg, service };
        }
    }
    return null;
}

export function formatPrice(price: number, period = 'mo') {
    if (price === 0) return 'Free';
    return `$${price}/${period}`;
}

export function getTierById(tierId?: string) {
    const tierKey = tierId?.toUpperCase() as keyof typeof PRICING_TIERS | undefined;
    return (tierKey && PRICING_TIERS[tierKey]) || PRICING_TIERS.FREE;
}

export function getYearlySavings(tier?: string) {
    const tierConfig = getTierById(tier);
    if (!tierConfig || tierConfig.price === 0) return 0;
    const monthlyTotal = tierConfig.price * 12;
    const yearlyPrice = tierConfig.priceYearly || monthlyTotal;
    return Math.round(monthlyTotal - yearlyPrice);
}

export function getMonthlyFromYearly(tier?: string) {
    const tierConfig = getTierById(tier);
    if (!tierConfig || !tierConfig.priceYearly) return tierConfig?.price || 0;
    return Math.round(tierConfig.priceYearly / 12);
}

export function getAddonById(addonId: string) {
    return CREDIT_ADDONS.find(a => a.id === addonId) || null;
}



export default {
    PRICING_TIERS,
    CREDIT_ADDONS,
    IMAGE_PACKAGES,
    PAYG_SERVICES,
    CREDIT_PACKAGES,
    CREDIT_COSTS,
    AI_MODELS_BY_TIER,
    IMAGE_GENERATORS_BY_TIER,
    VIDEO_PROVIDERS_BY_TIER,
    AUDIO_PROVIDERS_BY_TIER,

    formatPrice,
    getTierById,
    getYearlySavings,
    getMonthlyFromYearly,
    getServiceById,
    getPackageById,
    getAddonById
};

export const DURATION_MULTIPLIERS = { 5: 1.0, 8: 1.6, 10: 2.0, 15: 3.0, 20: 4.0 };
export const RESOLUTION_MULTIPLIERS = { '480p': 1.0, '720p': 1.4, '1080p': 2.0, '4k': 4.0 };

export interface EstimateCreditsOptions {
    feature?: string;
    action?: string;
    duration?: number;
    quality?: string;
    message?: string;
}

export const estimateCredits = ({ feature, action = 'generate', duration = 5, quality = 'standard', message = '' }: EstimateCreditsOptions = {}) => {
    if (feature === 'image') {
        if (action === 'remove_background') return 8;
        if (action === 'upscale_2x') return 15;
        if (action === 'upscale_4x') return 30;
        if (action === 'outpaint') return 20;
        if (action === 'edit') return 10;
        return ['hd', 'high', '1080p', '2k', '4k'].includes(String(quality).toLowerCase()) ? 25 : 15;
    }
    if (feature === 'video') {
        const normalized = ([5, 8, 10, 15, 20] as const).reduce((closest, current) => Math.abs(current - Number(duration || 5)) < Math.abs(closest - Number(duration || 5)) ? current : closest, 5 as 5 | 8 | 10 | 15 | 20);
        return ({ 5: 150, 8: 250, 10: 350, 15: 500, 20: 700 } as const)[normalized];
    }
    if (feature === 'audio') return action === 'music' ? (Number(duration) > 30 ? 80 : 40) : action === 'voice_clone' ? 50 : 5;
    if (feature === 'chat') return action === 'coding' ? 8 : action === 'reasoning' ? 5 : String(message).length > 2000 ? 2 : 1;
    return 1;
};
