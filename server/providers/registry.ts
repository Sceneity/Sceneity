/**
 * Provider & Model Central Registry - Sceneity / Intellstudio
 * 
 * Defines model capabilities, quality ratings, relative costs,
 * supported tasks, and fallback chains across modalities.
 */

export const MODEL_REGISTRY = {
    image: {
        'flux-schnell': {
            id: 'flux-schnell',
            name: 'FLUX Schnell',
            provider: 'fal',
            capability: 'standard',
            quality: 3,
            cost: 1,
            latencyMs: 1800,
            supportedTasks: ['text-to-image'],
            fallback: ['sdxl']
        },
        'flux-dev': {
            id: 'flux-dev',
            name: 'FLUX Dev',
            provider: 'flux',
            capability: 'standard',
            quality: 4,
            cost: 2,
            latencyMs: 3500,
            supportedTasks: ['text-to-image'],
            fallback: ['flux-schnell', 'sdxl']
        },
        'flux-pro': {
            id: 'flux-pro',
            name: 'FLUX Pro',
            provider: 'fal',
            capability: 'pro',
            quality: 4,
            cost: 4,
            latencyMs: 4500,
            supportedTasks: ['text-to-image', 'inpaint', 'outpaint'],
            fallback: ['flux-dev', 'flux-schnell']
        },
        'flux-2-pro': {
            id: 'flux-2-pro',
            name: 'FLUX 2 Pro',
            provider: 'fal',
            capability: 'pro',
            quality: 5,
            cost: 5,
            latencyMs: 4000,
            supportedTasks: ['text-to-image', 'inpaint', 'outpaint'],
            fallback: ['flux-pro', 'flux-dev']
        },
        'gpt-image': {
            id: 'gpt-image',
            name: 'GPT Image / DALL-E 3',
            provider: 'openai',
            capability: 'premium',
            quality: 5,
            cost: 6,
            latencyMs: 6000,
            supportedTasks: ['text-to-image'],
            fallback: ['flux-2-pro', 'flux-pro']
        },
        'sdxl': {
            id: 'sdxl',
            name: 'Stable Diffusion XL',
            provider: 'stability',
            capability: 'standard',
            quality: 3,
            cost: 2,
            latencyMs: 2200,
            supportedTasks: ['text-to-image', 'inpaint', 'outpaint', 'upscale', 'remove-background', 'relight'],
            fallback: ['flux-schnell']
        },
        'ideogram': {
            id: 'ideogram',
            name: 'Ideogram v2',
            provider: 'ideogram',
            capability: 'pro',
            quality: 4,
            cost: 4,
            latencyMs: 5000,
            supportedTasks: ['text-to-image', 'typography'],
            fallback: ['flux-pro']
        },
        'recraft-v3': {
            id: 'recraft-v3',
            name: 'Recraft v3',
            provider: 'recraft',
            capability: 'pro',
            quality: 5,
            cost: 3,
            latencyMs: 4000,
            supportedTasks: ['text-to-image', 'vector', 'icon', 'illustration'],
            fallback: ['ideogram', 'flux-pro']
        }
    },

    video: {
        'minimax': {
            id: 'minimax',
            name: 'MiniMax Video-01',
            provider: 'minimax',
            capability: 'trial',
            quality: 2,
            cost: 4,
            latencyMs: 25000,
            supportedTasks: ['text-to-video', 'image-to-video'],
            fallback: ['wan-2.1']
        },
        'wan-2.1': {
            id: 'wan-2.1',
            name: 'Wan 2.1',
            provider: 'wan',
            capability: 'standard',
            quality: 3,
            cost: 6,
            latencyMs: 20000,
            supportedTasks: ['text-to-video', 'image-to-video'],
            fallback: ['minimax']
        },
        'kling-standard': {
            id: 'kling-standard',
            name: 'Kling Standard',
            provider: 'kling',
            capability: 'pro',
            quality: 4,
            cost: 8,
            latencyMs: 30000,
            supportedTasks: ['text-to-video', 'image-to-video'],
            fallback: ['wan-2.1']
        },
        'kling-pro': {
            id: 'kling-pro',
            name: 'Kling Pro',
            provider: 'kling',
            capability: 'pro',
            quality: 5,
            cost: 12,
            latencyMs: 45000,
            supportedTasks: ['text-to-video', 'image-to-video'],
            fallback: ['kling-standard', 'wan-2.1']
        },
        'veo': {
            id: 'veo',
            name: 'Google Veo',
            provider: 'googleveo',
            capability: 'cinematic',
            quality: 5,
            cost: 15,
            latencyMs: 50000,
            supportedTasks: ['text-to-video', 'image-to-video'],
            fallback: ['kling-pro', 'kling-standard']
        },
        'runway': {
            id: 'runway',
            name: 'Runway Gen-3',
            provider: 'runway',
            capability: 'cinematic',
            quality: 5,
            cost: 15,
            latencyMs: 40000,
            supportedTasks: ['text-to-video', 'image-to-video'],
            fallback: ['kling-pro', 'wan-2.1']
        },
        'gen4.5': {
            id: 'gen4.5',
            name: 'Runway Gen-4.5',
            provider: 'runway',
            capability: 'cinematic',
            quality: 5,
            cost: 15,
            latencyMs: 40000,
            supportedTasks: ['text-to-video', 'image-to-video'],
            fallback: ['runway', 'kling-pro', 'wan-2.1']
        },
        'gen-4.5': {
            id: 'gen-4.5',
            name: 'Runway Gen-4.5',
            provider: 'runway',
            capability: 'cinematic',
            quality: 5,
            cost: 15,
            latencyMs: 40000,
            supportedTasks: ['text-to-video', 'image-to-video'],
            fallback: ['runway', 'kling-pro', 'wan-2.1']
        },
        'gen3': {
            id: 'gen3',
            name: 'Runway Gen-3',
            provider: 'runway',
            capability: 'cinematic',
            quality: 5,
            cost: 15,
            latencyMs: 40000,
            supportedTasks: ['text-to-video', 'image-to-video'],
            fallback: ['runway', 'kling-pro', 'wan-2.1']
        },
        'gen-3': {
            id: 'gen-3',
            name: 'Runway Gen-3',
            provider: 'runway',
            capability: 'cinematic',
            quality: 5,
            cost: 15,
            latencyMs: 40000,
            supportedTasks: ['text-to-video', 'image-to-video'],
            fallback: ['runway', 'kling-pro', 'wan-2.1']
        },
        'pika-2.0': {
            id: 'pika-2.0',
            name: 'Pika 2.0',
            provider: 'pika',
            capability: 'standard',
            quality: 4,
            cost: 8,
            latencyMs: 25000,
            supportedTasks: ['text-to-video', 'image-to-video', 'pikaffects'],
            fallback: ['kling-standard', 'wan-2.1']
        },
        'luma-ray-2': {
            id: 'luma-ray-2',
            name: 'Luma Ray 2',
            provider: 'luma',
            capability: 'cinematic',
            quality: 5,
            cost: 12,
            latencyMs: 30000,
            supportedTasks: ['text-to-video', 'image-to-video'],
            fallback: ['runway', 'kling-pro']
        }
    },

    audio: {
        'tts-basic': {
            id: 'tts-basic',
            name: 'System TTS',
            provider: 'system',
            capability: 'basic',
            quality: 2,
            cost: 1,
            latencyMs: 500,
            supportedTasks: ['text-to-speech'],
            fallback: []
        },
        'elevenlabs': {
            id: 'elevenlabs',
            name: 'ElevenLabs Multilingual',
            provider: 'elevenlabs',
            capability: 'hd',
            quality: 5,
            cost: 2,
            latencyMs: 1200,
            supportedTasks: ['text-to-speech', 'voice-clone', 'sound-effects'],
            fallback: ['tts-basic']
        },
        'suno': {
            id: 'suno',
            name: 'Suno AI Music',
            provider: 'suno',
            capability: 'premium',
            quality: 5,
            cost: 10,
            latencyMs: 15000,
            supportedTasks: ['music-generation'],
            fallback: []
        },
        'freesound': {
            id: 'freesound',
            name: 'Freesound Library',
            provider: 'freesound',
            capability: 'standard',
            quality: 3,
            cost: 1,
            latencyMs: 300,
            supportedTasks: ['sound-effects'],
            fallback: []
        },
        'deepgram-aura': {
            id: 'deepgram-aura',
            name: 'Deepgram Aura TTS',
            provider: 'deepgram',
            capability: 'standard',
            quality: 4,
            cost: 1,
            latencyMs: 250,
            supportedTasks: ['text-to-speech'],
            fallback: ['elevenlabs']
        },
        'cartesia-sonic': {
            id: 'cartesia-sonic',
            name: 'Cartesia Sonic Ultra-Fast TTS',
            provider: 'cartesia',
            capability: 'hd',
            quality: 5,
            cost: 2,
            latencyMs: 150,
            supportedTasks: ['text-to-speech'],
            fallback: ['elevenlabs']
        },
        'google-lyria': {
            id: 'google-lyria',
            name: 'Google Lyria MusicFX',
            provider: 'google-lyria',
            capability: 'premium',
            quality: 5,
            cost: 8,
            latencyMs: 12000,
            supportedTasks: ['music-generation'],
            fallback: ['suno']
        },
        'ambience-engine': {
            id: 'ambience-engine',
            name: 'Cinematic Ambience Engine',
            provider: 'ambience-foley',
            capability: 'hd',
            quality: 5,
            cost: 2,
            latencyMs: 2000,
            supportedTasks: ['sound-effects', 'ambience'],
            fallback: ['elevenlabs', 'freesound']
        },
        'foley-engine': {
            id: 'foley-engine',
            name: 'Studio Foley SFX Engine',
            provider: 'ambience-foley',
            capability: 'hd',
            quality: 5,
            cost: 2,
            latencyMs: 1500,
            supportedTasks: ['sound-effects', 'foley'],
            fallback: ['elevenlabs', 'freesound']
        }
    },

    chat: {
        'deepseek-v4-flash': {
            id: 'deepseek-v4-flash',
            name: 'DeepSeek V4 Flash',
            provider: 'deepseek',
            capability: 'basic',
            quality: 3,
            cost: 1,
            latencyMs: 400,
            supportedTasks: ['chat', 'summarize'],
            fallback: ['gemini-flash-lite']
        },
        'gemini-flash-lite': {
            id: 'gemini-flash-lite',
            name: 'Gemini Flash Lite',
            provider: 'gemini',
            capability: 'basic',
            quality: 3,
            cost: 1,
            latencyMs: 450,
            supportedTasks: ['chat', 'summarize'],
            fallback: ['deepseek-v4-flash']
        },
        'gemini-2.5-flash': {
            id: 'gemini-2.5-flash',
            name: 'Gemini 2.5 Flash',
            provider: 'gemini',
            capability: 'standard',
            quality: 4,
            cost: 2,
            latencyMs: 550,
            supportedTasks: ['chat', 'coding', 'analysis'],
            fallback: ['gpt-4o-mini']
        },
        'gpt-4o-mini': {
            id: 'gpt-4o-mini',
            name: 'GPT-4o Mini',
            provider: 'openai',
            capability: 'standard',
            quality: 4,
            cost: 2,
            latencyMs: 600,
            supportedTasks: ['chat', 'coding'],
            fallback: ['gemini-2.5-flash']
        },
        'claude-sonnet': {
            id: 'claude-sonnet',
            name: 'Claude 3.5 Sonnet',
            provider: 'openai', // routed via provider proxy or adapter
            capability: 'advanced',
            quality: 5,
            cost: 4,
            latencyMs: 900,
            supportedTasks: ['chat', 'coding', 'reasoning'],
            fallback: ['gemini-pro']
        },
        'gemini-pro': {
            id: 'gemini-pro',
            name: 'Gemini 1.5 Pro',
            provider: 'gemini',
            capability: 'advanced',
            quality: 5,
            cost: 4,
            latencyMs: 850,
            supportedTasks: ['chat', 'reasoning'],
            fallback: ['claude-sonnet']
        },
        'gpt-5.5': {
            id: 'gpt-5.5',
            name: 'GPT-5.5',
            provider: 'openai',
            capability: 'premium',
            quality: 5,
            cost: 6,
            latencyMs: 1000,
            supportedTasks: ['chat', 'reasoning', 'coding'],
            fallback: ['claude-sonnet']
        }
    }
};

/**
 * Get all models for a given modality
 */
export function getModelsForModality(modality: any) {
    const norm = modality === 'text' ? 'chat' : modality;
    return (MODEL_REGISTRY as Record<string, any>)[norm] || {};
}

/**
 * Find model config by ID across modalities
 */
export function findModelById(modelId: any) {
    if (!modelId) return null;
    const reg = MODEL_REGISTRY as Record<string, Record<string, any>>;
    for (const modality of Object.keys(reg)) {
        if (reg[modality]?.[modelId]) {
            return { ...reg[modality][modelId], modality };
        }
    }
    return null;
}

export default {
    MODEL_REGISTRY,
    getModelsForModality,
    findModelById
};
