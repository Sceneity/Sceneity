/**
 * Server-side Pricing Configuration - Sceneity Tier System
 * Updated: February 2026
 * 
 * Pricing: $9 Basic, $20 Pro, $40 Power
 * Free: DeepSeek V4 Flash, Gemini Flash Lite, DeepSeek Chat
 * Features: API access included in paid plans
 */

// ═══════════════════════════════════════════════════════════════════════════════
// PRICING TIERS
// ═══════════════════════════════════════════════════════════════════════════════

export const PRICING_TIERS = {
    FREE: {
        id: 'free',
        name: 'Free',
        description: 'Get started with AI',
        price: 0,
        monthlyPrice: 0,
        priceYearly: 0,
        credits: 100,
        dailyCredits: 100,
        color: '#6b7280',
        popular: false,
        internal: true,
        capabilities: {
            chat: 'basic',
            image: 'standard',
            video: 'trial',
            audio: 'basic',
            music: 'basic'
        },
        features: [
            'Chat — Basic (GPT-4o mini, Gemini Flash Lite, DeepSeek)',
            'Coding — Basic',
            'Image — FLUX Schnell',
            'Video — MiniMax Trial',
            'Voice — Basic TTS',
            'Flow Studio — Visual DAG canvas (Trial)',
            'Video Editor — Basic timeline editing',
            '100 daily credits'
        ],
        apiAccess: {
            chat: ['gpt-4o-mini', 'gemini-flash-lite', 'deepseek-v4-flash', 'deepseek-chat'],
            image: ['flux-schnell'],
            video: ['minimax'],
            audio: ['tts-basic'],
            agent: false
        },
        limits: {
            imageResolution: '1024',
            videoDuration: 5,
            concurrentJobs: 1,
            messagesPerDay: 20,
            tasksPerDay: 5,
            imagesPerDay: 5,
            imagesPerWeek: 20,
            audioPerDay: 5,
            videosPerMonth: 2,
            maxVideoResolution: 480,
            maxTokens: 4000,
            storageGB: 0.5,
            maxFileSize: 5,
            concurrentTasks: 1,
            scheduledTasks: 0
        }
    },

    BASIC: {
        id: 'basic',
        name: 'Basic',
        description: 'For personal projects',
        price: 9,
        monthlyPrice: 9,
        priceYearly: 84,
        credits: 2000,
        monthlyCredits: 2000,
        color: '#3b82f6',
        popular: false,
        capabilities: {
            chat: 'standard',
            image: 'standard',
            video: 'standard',
            audio: 'standard',
            music: 'standard'
        },
        features: [
            '2,000 monthly credits',
            'Chat — GPT-5 Nano, Gemini 2.5 Flash',
            'Coding — DeepSeek V3',
            'Image — FLUX Dev + SDXL',
            'Video — Wan 2.1',
            'Voice — ElevenLabs Basic & Music',
            'Flow Studio — Unlimited pipelines & DAG execution',
            'AI Video Editor — Subtitles & Voiceover'
        ],
        apiAccess: {
            chat: { main: 'gemini-2.5-flash', fast: 'gpt-5-nano', coding: 'deepseek-v3', fallback: 'gemini-2.5-flash' },
            image: { main: 'flux-dev', chat: 'flux-dev', backup: 'sdxl' },
            video: { main: 'wan-2.1', backup: 'hailuo' },
            audio: { main: 'elevenlabs-basic', music: 'music-basic' },
            agent: true
        },
        limits: {
            imageResolution: '2048',
            videoDuration: 10,
            concurrentJobs: 2,
            messagesPerMonth: 500,
            tokensPerMonth: 500000,
            imagesPerMonth: 100,
            audioPerMonth: 15,
            videosPerMonth: 10,
            maxVideoResolution: 720,
            maxTokens: 32000,
            storageGB: 25,
            maxFileSize: 100,
            concurrentTasks: 2,
            scheduledTasks: 20
        },
        limitsYearly: {
            messagesPerMonth: 500,
            tokensPerMonth: 500000,
            imagesPerMonth: 300,
            audioPerMonth: 50,
            videosPerMonth: 120,
            maxVideoResolution: 720,
            maxTokens: 32000,
            storageGB: 25,
            maxFileSize: 100,
            concurrentTasks: 2,
            scheduledTasks: 20
        }
    },

    PRO: {
        id: 'pro',
        name: 'Pro',
        description: 'For professional work',
        price: 20,
        monthlyPrice: 20,
        priceYearly: 192,
        credits: 5000,
        monthlyCredits: 5000,
        color: '#8b5cf6',
        popular: true,
        capabilities: {
            chat: 'advanced',
            image: 'pro',
            video: 'pro',
            audio: 'hd',
            music: 'pro'
        },
        features: [
            '5,000 monthly credits',
            'Chat — Claude Sonnet, Gemini Pro',
            'Coding — Claude Sonnet',
            'Image — FLUX Pro & Higher Resolution',
            'Video — Kling Standard Video',
            'Voice — ElevenLabs HD & Music Pro',
            'Flow Studio — Advanced nodes & automation',
            'Storyboard Studio — Multi-scene script-to-video',
            'AI Video Editor — Full Suite (Talking Head, Director)',
            'Commercial license • Priority queue'
        ],
        apiAccess: {
            chat: { main: 'claude-sonnet', coding: 'claude-sonnet', fast: 'gpt-5-nano', advanced: 'gemini-pro', backup: 'gemini-pro' },
            image: { main: 'flux-pro', chat: 'flux-pro', fast: 'sdxl-turbo', backup: 'sdxl-turbo' },
            video: { main: 'kling-standard', backup: 'wan-2.1-pro' },
            audio: { main: 'voice-pro', music: 'music-pro' },
            agent: true
        },
        limits: {
            imageResolution: '4096',
            videoDuration: 15,
            concurrentJobs: 4,
            messagesPerMonth: 2000,
            tokensPerMonth: 2000000,
            imagesPerMonth: 300,
            audioPerMonth: 40,
            videosPerMonth: 40,
            maxVideoResolution: 1080,
            maxTokens: 64000,
            storageGB: 50,
            maxFileSize: 200,
            concurrentTasks: 4,
            scheduledTasks: 20
        },
        limitsYearly: {
            messagesPerMonth: 2000,
            tokensPerMonth: 2000000,
            imagesPerMonth: 800,
            audioPerMonth: 100,
            videosPerMonth: 480,
            maxVideoResolution: 1080,
            maxTokens: 64000,
            storageGB: 50,
            maxFileSize: 200,
            concurrentTasks: 4,
            scheduledTasks: 20
        }
    },

    POWER: {
        id: 'power',
        name: 'Power',
        description: 'Unlimited AI power',
        price: 40,
        monthlyPrice: 40,
        priceYearly: 384,
        credits: 10000,
        monthlyCredits: 10000,
        color: '#f59e0b',
        popular: false,
        capabilities: {
            chat: 'premium',
            image: 'premium',
            video: 'cinematic',
            audio: 'premium',
            music: 'premium'
        },
        features: [
            '10,000 monthly credits',
            'Chat — GPT-5.5, Claude Opus',
            'Coding — GPT-5.5 + Claude Opus',
            'Image — GPT Image + FLUX Pro',
            'Video — Veo + Kling Pro (4K HDR)',
            'Voice — ElevenLabs Premium & Dubbing',
            'Flow Studio & Storyboard — Maximum concurrency & priority',
            'AI Video Editor — 4K HDR export & complete AI suite',
            'All premium APIs • Priority queue'
        ],
        apiAccess: {
            chat: { main: 'gpt-5.5', fast: 'gemini-2.5-flash', coding: 'gpt-5.5', flash: 'gpt-5.5', reasoning: 'claude-opus', backup: 'claude-opus' },
            image: { main: 'gpt-image', fast: 'flux-pro', editing: 'premium-editor', backup: 'flux-pro' },
            video: { main: 'veo', cinematic: 'veo', backup: 'kling-pro' },
            audio: { main: 'elevenlabs-quality', music: 'music-premium' },
            agent: true
        },
        limits: {
            imageResolution: '4096',
            videoDuration: 30,
            concurrentJobs: 8,
            messagesPerMonth: 5000,
            tokensPerMonth: 5000000,
            imagesPerMonth: 750,
            audioPerMonth: 100,
            videosPerMonth: 100,
            maxVideoResolution: 2160,
            maxTokens: 128000,
            storageGB: 100,
            maxFileSize: 500,
            concurrentTasks: 8,
            scheduledTasks: 20
        },
        limitsYearly: {
            messagesPerMonth: 5000,
            tokensPerMonth: 5000000,
            imagesPerMonth: 2000,
            audioPerMonth: 200,
            videosPerMonth: 1200,
            maxVideoResolution: 2160,
            maxTokens: 128000,
            storageGB: 100,
            maxFileSize: 500,
            concurrentTasks: 20,
            scheduledTasks: 20
        },
        creditAddons: true
    },

    // Admin tier - internal only
    ADMIN: {
        id: 'admin',
        name: 'Admin',
        description: 'Full system access',
        price: 0,
        priceYearly: 0,
        credits: -1, // Unlimited
        color: '#ef4444',
        popular: false,
        internal: true,
        features: ['Unlimited everything', 'Admin panel', 'User management'],
        apiAccess: {
            chat: ['*'],
            image: ['*'],
            agent: true
        },
        limits: {
            messagesPerDay: -1,
            tasksPerDay: -1,
            imagesPerMonth: -1,
            maxTokens: -1,
            storageGB: -1,
            maxFileSize: -1,
            concurrentTasks: -1,
            scheduledTasks: -1
        }
    }
};

// ═══════════════════════════════════════════════════════════════════════════════
// CREDIT ADD-ON PACKAGES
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
// API MODELS CONFIGURATION
// ═══════════════════════════════════════════════════════════════════════════════

export const API_MODELS = {
    // ─── Chat Models ─────────────────────────────────────────────────
    // Free Tier
    'deepseek-v4-flash': {
        name: 'DeepSeek V4 Flash',
        provider: 'deepseek',
        type: 'chat',
        tier: 'free',
        creditCost: 1,
        maxTokens: 128000,
        description: 'Latest DeepSeek Flash model'
    },
    'gemini-flash-lite': {
        name: 'Gemini Flash Lite',
        provider: 'google',
        type: 'chat',
        tier: 'free',
        creditCost: 1,
        maxTokens: 32000,
        description: 'Fast Gemini fallback model'
    },
    'deepseek-chat': {
        name: 'DeepSeek Chat',
        provider: 'deepseek',
        type: 'chat',
        tier: 'free',
        creditCost: 1,
        maxTokens: 32000,
        description: 'DeepSeek conversational model'
    },
    'gpt-4o-mini': {
        name: 'GPT-4o mini',
        provider: 'openai',
        type: 'chat',
        tier: 'free',
        creditCost: 1,
        maxTokens: 16000,
        description: 'Fast and affordable'
    },
    // Basic Tier
    'gemini-2.5-flash': {
        name: 'Gemini 2.5 Flash',
        provider: 'google',
        type: 'chat',
        tier: 'basic',
        creditCost: 2,
        maxTokens: 64000,
        description: 'Latest Gemini 2.5 Flash model'
    },
    'gpt-5-nano': {
        name: 'GPT-5 Nano',
        provider: 'openai',
        type: 'chat',
        tier: 'basic',
        creditCost: 2,
        maxTokens: 64000,
        description: 'Fast and efficient GPT-5 Nano'
    },
    'deepseek-v3': {
        name: 'DeepSeek V3',
        provider: 'deepseek',
        type: 'chat',
        tier: 'basic',
        creditCost: 2,
        maxTokens: 64000,
        description: 'Powerful DeepSeek V3 model'
    },
    'gemini-flash': {
        name: 'Gemini Flash',
        provider: 'google',
        type: 'chat',
        tier: 'basic',
        creditCost: 2,
        maxTokens: 32000,
        description: 'Fast and efficient'
    },
    'deepseek': {
        name: 'DeepSeek',
        provider: 'deepseek',
        type: 'chat',
        tier: 'basic',
        creditCost: 2,
        maxTokens: 16000,
        description: 'Coding specialist'
    },
    // Pro Tier
    'claude-sonnet': {
        name: 'Claude Sonnet',
        provider: 'anthropic',
        type: 'chat',
        tier: 'pro',
        creditCost: 4,
        maxTokens: 200000,
        description: 'Coding specialist'
    },
    'gemini-pro': {
        name: 'Gemini Pro',
        provider: 'google',
        type: 'chat',
        tier: 'pro',
        creditCost: 3,
        maxTokens: 32000,
        description: 'Advanced reasoning'
    },
    // Power Tier
    'gpt-5.5': {
        name: 'GPT-5.5',
        provider: 'openai',
        type: 'chat',
        tier: 'power',
        creditCost: 12,
        maxTokens: 128000,
        description: 'Most capable GPT model'
    },
    'claude-opus': {
        name: 'Claude Opus',
        provider: 'anthropic',
        type: 'chat',
        tier: 'power',
        creditCost: 10,
        maxTokens: 200000,
        description: 'Most capable Claude'
    },

    // ─── Image Models ────────────────────────────────────────────────
    'flux-schnell': {
        name: 'FLUX Schnell',
        provider: 'flux',
        type: 'image',
        tier: 'free',
        creditCost: 25,
        description: 'Fast FLUX image generation'
    },
    'flux-dev': {
        name: 'FLUX Dev',
        provider: 'flux',
        type: 'image',
        tier: 'basic',
        creditCost: 25,
        description: 'High-quality FLUX generation'
    },
    'flux-2-pro': {
        name: 'FLUX.2 Pro',
        provider: 'fal',
        type: 'image',
        tier: 'free',
        creditCost: 25,
        description: 'Fal.ai FLUX.2 Pro image generation'
    },
    'sdxl': {
        name: 'SDXL',
        provider: 'stability',
        type: 'image',
        tier: 'basic',
        creditCost: 25,
        description: 'Stable Diffusion XL'
    },
    'flux-pro': {
        name: 'FLUX Pro',
        provider: 'flux',
        type: 'image',
        tier: 'pro',
        creditCost: 25,
        description: 'Premium FLUX image generation'
    },
    'sdxl-turbo': {
        name: 'SDXL Turbo',
        provider: 'stability',
        type: 'image',
        tier: 'pro',
        creditCost: 25,
        description: 'Ultra-fast SDXL generation'
    },
    'gpt-image': {
        name: 'GPT Image',
        provider: 'openai',
        type: 'image',
        tier: 'power',
        creditCost: 25,
        description: 'OpenAI flagship image generation'
    },
    'premium-editor': {
        name: 'Premium Image Editor',
        provider: 'internal',
        type: 'image',
        tier: 'power',
        creditCost: 8,
        description: 'Premium image editing tools'
    },

    // ─── Video Models ────────────────────────────────────────────────
    'minimax': {
        name: 'MiniMax',
        provider: 'minimax',
        type: 'video',
        tier: 'free',
        creditCost: 30,
        description: 'Free trial video generation'
    },
    'video-trial': {
        name: 'Video Preview',
        provider: 'internal',
        type: 'video',
        tier: 'free',
        creditCost: 30,
        description: 'Low-quality trial video'
    },
    'wan-2.1': {
        name: 'Wan 2.1',
        provider: 'wan',
        type: 'video',
        tier: 'basic',
        creditCost: 30,
        description: 'Standard video generation'
    },
    'hailuo': {
        name: 'Hailuo',
        provider: 'hailuo',
        type: 'video',
        tier: 'basic',
        creditCost: 25,
        description: 'Creative video generation'
    },
    'kling-standard': {
        name: 'Kling Standard',
        provider: 'kling',
        type: 'video',
        tier: 'pro',
        creditCost: 50,
        description: 'High-quality video generation'
    },
    'wan-2.1-pro': {
        name: 'Wan 2.1 Pro',
        provider: 'wan',
        type: 'video',
        tier: 'pro',
        creditCost: 40,
        description: 'Enhanced Wan video generation'
    },
    'kling-pro': {
        name: 'Kling Pro',
        provider: 'kling',
        type: 'video',
        tier: 'power',
        creditCost: 100,
        description: 'Professional video generation'
    },
    'veo': {
        name: 'Veo',
        provider: 'google',
        type: 'video',
        tier: 'power',
        creditCost: 150,
        description: 'Google premium video generation'
    },
    'premium-video': {
        name: 'Premium Video',
        provider: 'internal',
        type: 'video',
        tier: 'power',
        creditCost: 100,
        description: 'Premium video generation'
    },

    // ─── Audio Models ────────────────────────────────────────────────
    'tts-basic': {
        name: 'Basic TTS',
        provider: 'internal',
        type: 'audio',
        tier: 'free',
        creditCost: 5,
        description: 'Basic text-to-speech'
    },
    'music-basic': {
        name: 'Basic Music',
        provider: 'internal',
        type: 'audio',
        tier: 'basic',
        creditCost: 10,
        description: 'Basic music generation'
    },
    'voice-pro': {
        name: 'Pro Voice',
        provider: 'elevenlabs',
        type: 'audio',
        tier: 'pro',
        creditCost: 15,
        description: 'Better voice models'
    },
    'music-pro': {
        name: 'Pro Music',
        provider: 'internal',
        type: 'audio',
        tier: 'pro',
        creditCost: 20,
        description: 'Enhanced music generation'
    },
    'elevenlabs-quality': {
        name: 'ElevenLabs Quality',
        provider: 'elevenlabs',
        type: 'audio',
        tier: 'power',
        creditCost: 25,
        description: 'ElevenLabs-quality voice synthesis'
    },
    'music-premium': {
        name: 'Premium Music',
        provider: 'internal',
        type: 'audio',
        tier: 'power',
        creditCost: 30,
        description: 'Premium music models'
    }
};

// ═══════════════════════════════════════════════════════════════════════════════
// CREDIT PACKAGES
// ═══════════════════════════════════════════════════════════════════════════════

export const CREDIT_PACKAGES = [
    { id: 'credits_100', amount: 100, price: 5, popular: false },
    { id: 'credits_500', amount: 500, price: 20, popular: false },
    { id: 'credits_1000', amount: 1000, price: 35, popular: true },
    { id: 'credits_5000', amount: 5000, price: 150, popular: false },
    { id: 'credits_10000', amount: 10000, price: 250, popular: false }
];

// ═══════════════════════════════════════════════════════════════════════════════
// PAY AS YOU GO SERVICES
// ═══════════════════════════════════════════════════════════════════════════════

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

export function getPaygPackageById(packageId: any) {
    for (const service of Object.values(PAYG_SERVICES)) {
        const pkg = service.packages.find(p => p.id === packageId);
        if (pkg) {
            return { ...pkg, service };
        }
    }
    return null;
}

export function getCreditAddonById(addonId: any) {
    return CREDIT_ADDONS.find(a => a.id === addonId) || null;
}

// ═══════════════════════════════════════════════════════════════════════════════
// CREDIT COSTS
// ═══════════════════════════════════════════════════════════════════════════════

export const CREDIT_COSTS = {
    chat_simple: 1,
    chat_long: 2,
    chat_reasoning: 5,
    chat_coding: 8,
    chat_basic: 1,
    chat_advanced: 3,
    chat_gpt5_reasoning: 5,
    
    // Explicit model costs from spec
    chat_standard: 1,
    chat_gpt55: 5,

    image_standard: 15,
    image_hd: 25,
    image_premium_hd: 25,

    image_edit_bg_remove: 8,
    image_edit_object_remove: 10,
    image_edit_bg_replace: 10,
    image_edit_expand: 20,
    image_edit_inpaint: 10,
    image_edit_upscale_2x: 15,
    image_edit_upscale_4x: 30,

    // explicit video costs from spec
    video_5s: 150,
    video_8s: 250,
    video_10s: 350,
    video_15s: 500,
    video_20s: 700,
    video_minimax_5s: 150,
    video_minimax_8s: 250,
    video_kling_5s: 150,
    video_kling_8s: 250,
    video_veo_5s: 150,
    video_veo_8s: 250,

    video_edit_auto_caption: 10,
    video_edit_bg_remove: 30,
    video_edit_object_remove: 30,
    video_edit_enhance: 50,
    video_edit_upscale: 50,
    video_edit_reframe: 20,
    video_edit_translate: 20,
    video_edit_voice_clone: 50,

    audio_tts_per_min: 5,
    audio_tts: 5,
    audio_voice_clone: 50,
    audio_stt: 5,
    audio_cleanup: 10,

    music_30s: 40,
    music_1min: 80,
    music_2min: 160,

    video_editor_voiceover: 5,
    video_editor_song: 40,
    video_editor_text: 1,
    video_editor_captions: 10,
    video_editor_talking_head: 40,
    video_editor_script_to_video: 15,
    video_editor_vfx: 5,
    video_editor_vfx_apply: 10,
    video_editor_motion_track: 3,
    video_editor_broll: 150,
    video_editor_broll_script: 150,
    video_editor_ai_director: 10,
    video_editor_sound_effect: 5,
    video_editor_color_suggest: 1,
    video_editor_audio_process: 3,
    video_editor_inpainting: 30,
    video_editor_bg_removal: 30,
    video_editor_interpolate: 25,
    video_editor_upscale: 40,
    video_pipeline_analyze: 2,
    video_pipeline_generate: 5,
    video_pipeline_export: 5,

    other_rewrite: 2,
    other_translate: 2,
    other_summarize: 2,
    other_ocr: 3,
    other_pdf_chat: 5,
    other_ai_search: 2,

    task_simple: 10,
    task_medium: 25,
    task_complex: 50,
    tool_write_file: 2,
    tool_read_file: 1,
    tool_run_code: 5,
    tool_call_api: 3,
    tool_execute_sql: 4,
    tool_browser: 8,
    tool_shell: 6,

    // Flow Studio Node Execution
    flow_node_text: 2,
    flow_node_image: 15,
    flow_node_video: 25,
    flow_node_audio: 5,
    flow_node_music: 40,
    flow_node_3d: 35,
    flow_node_process: 1,
    flow_node_logic: 0,

    // Storyboard Studio
    storyboard_script_breakdown: 15,
    storyboard_shot_generate: 15
};

// ═══════════════════════════════════════════════════════════════════════════════
// HELPER FUNCTIONS
// ═══════════════════════════════════════════════════════════════════════════════

export const DURATION_MULTIPLIERS = {
    5: 1.0,
    8: 1.6,
    10: 2.0,
    15: 3.0,
    20: 4.0
};

export const RESOLUTION_MULTIPLIERS = {
    '480p': 1.0,
    '480': 1.0,
    '720p': 1.4,
    '720': 1.4,
    '1080p': 2.0,
    '1080': 2.0,
    '4k': 4.0,
    '2160p': 4.0,
    '2160': 4.0
};

const normalizeDuration = (duration: any) => {
    const requested = Number(duration) || 5;
    return [5, 8, 10, 15, 20].reduce((closest, current) => (
        Math.abs(current - requested) < Math.abs(closest - requested) ? current : closest
    ), 5);
};

const normalizeResolutionKey = (resolution = '480p') => {
    const value = String(resolution || '480p').trim().toLowerCase();
    if (value === 'standard') return '720p';
    if (value === 'high' || value === 'hd') return '1080p';
    if (value === 'uhd') return '4k';
    return value.endsWith('p') || value === '4k' ? value : `${value}p`;
};

export function getImageCreditCost({ quality = 'standard', action = 'generate' }: Record<string, any> = {}) {
    const normalizedAction = String(action || 'generate').toLowerCase();
    if (normalizedAction.includes('remove_background')) return CREDIT_COSTS.image_edit_bg_remove;
    if (normalizedAction.includes('upscale_4') || normalizedAction.includes('4x')) return CREDIT_COSTS.image_edit_upscale_4x;
    if (normalizedAction.includes('upscale_2') || normalizedAction.includes('2x')) return CREDIT_COSTS.image_edit_upscale_2x;
    if (normalizedAction.includes('outpaint') || normalizedAction.includes('expand')) return CREDIT_COSTS.image_edit_expand;
    if (normalizedAction.includes('edit')) return CREDIT_COSTS.image_edit_inpaint;

    const normalizedQuality = String(quality || 'standard').toLowerCase();
    return ['hd', 'high', '1080p', '2k', '4k'].includes(normalizedQuality)
        ? CREDIT_COSTS.image_hd
        : CREDIT_COSTS.image_standard;
}

export function getVideoCreditCost({ duration = 5, resolution, quality }: Record<string, any> = {}) {
    const normalizedDuration = normalizeDuration(duration);
    const fixedCost = (CREDIT_COSTS as Record<string, number>)[`video_${normalizedDuration}s`];
    if (fixedCost) return fixedCost;

    const durationMultiplier = (DURATION_MULTIPLIERS as Record<number, number>)[normalizedDuration] || 1;
    const resolutionMultiplier = (RESOLUTION_MULTIPLIERS as Record<string, number>)[normalizeResolutionKey(resolution || quality)] || 1;
    return Math.ceil(CREDIT_COSTS.video_5s * durationMultiplier * resolutionMultiplier);
}

export function getAudioCreditCost({ type = 'tts', durationSeconds = 0 }: Record<string, any> = {}) {
    const normalizedType = String(type || 'tts').toLowerCase();
    if (normalizedType.includes('clone')) return CREDIT_COSTS.audio_voice_clone;
    if (normalizedType.includes('music')) return Number(durationSeconds) > 30 ? CREDIT_COSTS.music_1min : CREDIT_COSTS.music_30s;
    return CREDIT_COSTS.audio_tts;
}

export function getChatCreditCost({ mode = 'simple', message = '', provider = '' }: Record<string, any> = {}) {
    const normalizedMode = String(mode || '').toLowerCase();
    const normalizedProvider = String(provider || '').toLowerCase();
    
    if (normalizedMode === 'coding' || normalizedMode.includes('code')) {
        return CREDIT_COSTS.chat_coding || 8;
    }
    if (normalizedMode === 'reasoning' || normalizedMode.includes('reason')) {
        return CREDIT_COSTS.chat_reasoning || 5;
    }
    if (normalizedProvider === 'professional' || normalizedProvider === 'power' || normalizedProvider === 'gpt-5.5' || normalizedProvider.includes('opus')) {
        return CREDIT_COSTS.chat_gpt55 || 5;
    }
    if (normalizedMode === 'long' || String(message).length > 2000) {
        return CREDIT_COSTS.chat_long || 2;
    }
    
    return CREDIT_COSTS.chat_simple || 1;
}

export function getOtherToolCreditCost(type = '') {
    const key = String(type || '').toLowerCase().replace(/[-\s]+/g, '_');
    const map: Record<string, number> = {
        rewrite: CREDIT_COSTS.other_rewrite,
        ai_rewrite: CREDIT_COSTS.other_rewrite,
        translate: CREDIT_COSTS.other_translate,
        summarize: CREDIT_COSTS.other_summarize,
        summarise: CREDIT_COSTS.other_summarize,
        ocr: CREDIT_COSTS.other_ocr,
        pdf_chat: CREDIT_COSTS.other_pdf_chat,
        search: CREDIT_COSTS.other_ai_search,
        ai_search: CREDIT_COSTS.other_ai_search
    };
    return map[key] || 1;
}

export function getTierById(tierId: any) {
    if (!tierId) return PRICING_TIERS.FREE;
    const isYearly = tierId.endsWith('_yearly');
    const baseId = isYearly ? tierId.replace('_yearly', '') : tierId;
    const tierKey = baseId.toUpperCase();
    const tier: any = (PRICING_TIERS as Record<string, any>)[tierKey] || PRICING_TIERS.FREE;

    if (isYearly && tier.limitsYearly) {
        return {
            ...tier,
            limits: { ...tier.limits, ...tier.limitsYearly }
        };
    }
    return tier;
}

export function getTierByName(name: any) {
    return Object.values(PRICING_TIERS).find(t => t.name.toLowerCase() === name?.toLowerCase()) || PRICING_TIERS.FREE;
}

export function isUnlimited(value: any) {
    return value === -1;
}

export function formatLimit(value: any, unit = '') {
    if (isUnlimited(value)) return 'Unlimited';
    if (value === 0) return 'None';
    return `${value.toLocaleString()}${unit}`;
}

export function formatPrice(price: any, period = 'mo') {
    if (price === 0) return 'Free';
    return `$${price}/${period}`;
}

export function canUseModel(tier: any, modelId: any) {
    const tierConfig = getTierById(tier);
    const access = tierConfig.apiAccess;

    const accessIncludes = (featureAccess: any, id: any) => {
        if (Array.isArray(featureAccess)) {
            return featureAccess.includes('*') || featureAccess.includes(id);
        }
        if (typeof featureAccess === 'object') {
            const values = Object.values(featureAccess);
            return values.includes('*') || values.includes(id);
        }
        return false;
    };

    if (accessIncludes(access.chat, '*') || accessIncludes(access.image, '*')) return true;

    const model = (API_MODELS as Record<string, any>)[modelId];
    if (!model) return false;

    if (model.type === 'chat') {
        return accessIncludes(access.chat, modelId);
    } else if (model.type === 'image') {
        return accessIncludes(access.image, modelId);
    } else if (model.type === 'video') {
        return accessIncludes(access.video, modelId);
    } else if (model.type === 'audio') {
        return accessIncludes(access.audio, modelId);
    }

    return false;
}

export function getModelCost(modelId: any) {
    const model = (API_MODELS as Record<string, any>)[modelId];
    return model?.creditCost || 1;
}

export function getRequiredTier(modelId: any) {
    const model = (API_MODELS as Record<string, any>)[modelId];
    return model?.tier || 'free';
}

export function getTierOrder(tierId: any) {
    const order: Record<string, number> = { free: 0, basic: 1, pro: 2, power: 3, admin: 4 };
    return order[tierId?.toLowerCase()] ?? 0;
}

export function compareTiers(tier1: any, tier2: any) {
    return getTierOrder(tier1) - getTierOrder(tier2);
}

export function hasAccess(userTier: any, requiredTier: any) {
    return getTierOrder(userTier) >= getTierOrder(requiredTier);
}

export function getAvailableModels(tier: any) {
    const tierConfig = getTierById(tier);
    const chatAccess = tierConfig.apiAccess.chat;
    const imageAccess = tierConfig.apiAccess.image;

    const getValues = (access: any) => {
        if (Array.isArray(access)) return access;
        if (typeof access === 'object') return Object.values(access);
        return [];
    };

    const chatModels = getValues(chatAccess);
    const imageModels = getValues(imageAccess);
    const videoModels = getValues(tierConfig.apiAccess?.video);
    const audioModels = getValues(tierConfig.apiAccess?.audio);

    if (chatModels.includes('*')) {
        return Object.keys(API_MODELS);
    }

    return [...chatModels, ...imageModels, ...videoModels, ...audioModels].filter(m => m !== '*');
}

export function canUseTool(tier: any, tool: any) {
    const toolTiers: Record<string, string> = {
        'write_file': 'free',
        'read_file': 'free',
        'run_code': 'basic',
        'call_api': 'basic',
        'execute_sql': 'pro',
        'browser': 'basic',
        'shell_run': 'pro',
        'run_command': 'pro',
        'npm_run': 'basic',
        'install_packages': 'basic'
    };

    const requiredTier = toolTiers[tool] || 'basic';
    return hasAccess(tier, requiredTier);
}

export function canPurchaseAddons(tier: any) {
    const tierConfig = getTierById(tier);
    return tierConfig.creditAddons === true || tier === 'admin';
}

export function isAdmin(tier: any) {
    return tier?.toLowerCase() === 'admin';
}

export function getImageLimit(tier: any) {
    const tierConfig = getTierById(tier);
    return tierConfig.limits?.imagesPerMonth || 0;
}

export function getDailyImageLimit(tier: any) {
    const tierConfig = getTierById(tier);
    return tierConfig.limits?.imagesPerDay || 0;
}

// AI Models grouped by tier for easy reference
export const AI_MODELS_BY_TIER = {
    free: ['deepseek-v4-flash', 'gemini-flash-lite', 'deepseek-chat'],
    basic: ['gemini-2.5-flash', 'gpt-5-nano', 'deepseek-v3', 'gemini-flash', 'deepseek'],
    pro: ['gemini-2.5-flash', 'deepseek-v3', 'gpt-5-nano', 'claude-sonnet', 'gemini-flash', 'deepseek'],
    power: ['gpt-5.5', 'gpt-5-nano', 'deepseek-v3', 'gemini-2.5-flash', 'claude-sonnet', 'gemini-pro']
};

// Image generators grouped by tier
export const IMAGE_GENERATORS_BY_TIER = {
    free: ['flux-2-pro', 'flux-schnell'],
    basic: ['flux-2-pro', 'flux-dev', 'sdxl'],
    pro: ['flux-2-pro', 'flux-pro', 'sdxl-turbo'],
    power: ['flux-2-pro', 'flux-pro', 'gpt-image', 'premium-editor']
};

// Video providers grouped by tier
export const VIDEO_PROVIDERS_BY_TIER = {
    free: ['video-trial'],
    basic: ['wan-2.1', 'hailuo'],
    pro: ['kling-standard', 'wan-2.1-pro'],
    power: ['kling-pro', 'veo', 'premium-video']
};

// Audio providers grouped by tier
export const AUDIO_PROVIDERS_BY_TIER = {
    free: ['tts-basic'],
    basic: ['tts-basic', 'music-basic'],
    pro: ['voice-pro', 'music-pro'],
    power: ['elevenlabs-quality', 'music-premium']
};

export function getDefaultProvider(tier: any, feature: any, variant = null) {
    const normalizedTier = String(tier || 'free').toLowerCase();
    if (feature === 'image' && !variant) {
        if (normalizedTier === 'power' || normalizedTier === 'admin') {
            return 'gpt-image';
        }
    }
    const tierConfig = getTierById(tier);
    const access = tierConfig.apiAccess?.[feature];
    if (!access) return null;

    if (Array.isArray(access)) {
        if (feature === 'image' && (normalizedTier === 'power' || normalizedTier === 'admin')) {
            return 'gpt-image';
        }
        return access.includes('*') ? null : access[0];
    }

    if (variant && access[variant]) return access[variant];
    return access.main || null;
}

export function getBackupProvider(tier: any, feature: any) {
    const tierConfig = getTierById(tier);
    const access = tierConfig.apiAccess?.[feature];
    if (!access || Array.isArray(access)) return null;
    return access.backup || null;
}

export default {
    PRICING_TIERS,
    CREDIT_ADDONS,
    API_MODELS,
    CREDIT_PACKAGES,
    PAYG_SERVICES,
    CREDIT_COSTS,
    DURATION_MULTIPLIERS,
    RESOLUTION_MULTIPLIERS,
    AI_MODELS_BY_TIER,
    IMAGE_GENERATORS_BY_TIER,
    VIDEO_PROVIDERS_BY_TIER,
    AUDIO_PROVIDERS_BY_TIER,

    getTierById,
    getTierByName,
    getPaygPackageById,
    getCreditAddonById,
    isUnlimited,
    formatLimit,
    formatPrice,
    canUseModel,
    canUseTool,
    canPurchaseAddons,
    getModelCost,
    getRequiredTier,
    getTierOrder,
    compareTiers,
    hasAccess,
    getAvailableModels,
    getImageLimit,
    getDailyImageLimit,
    isAdmin,
    getDefaultProvider,
    getBackupProvider,
    getImageCreditCost,
    getVideoCreditCost,
    getAudioCreditCost,
    getChatCreditCost,
    getOtherToolCreditCost
};

