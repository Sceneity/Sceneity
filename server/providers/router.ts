import GeminiProvider from './geminiprovider.js';
import OpenAIProvider from './openaiprovider.js';
import DeepSeekProvider from './deepseekprovider.js';
import StabilityProvider from './stabilityprovider.js';
import ElevenLabsProvider from './elevenlabsprovider.js';
import KlingProvider from './klingprovider.js';
import RunwayProvider from './runwayprovider.js';
import WanProvider from './wanprovider.js';
import MinimaxProvider from './minimaxprovider.js';
import GoogleVeoProvider from './googleveoprovider.js';
import FluxProvider from './fluxprovider.js';
import IdeogramProvider from './ideogramprovider.js';
import MidjourneyProvider from './midjourneyprovider.js';
import SeedreamProvider from './seedreamprovider.js';
import FalProvider from './falprovider.js';
import SunoProvider from './sunoprovider.js';
import ReplicateProvider from './replicateprovider.js';
import RecraftProvider from './recraftprovider.js';
import PikaProvider from './pikaprovider.js';
import LumaProvider from './lumaprovider.js';
import TopazProvider from './topazprovider.js';
import DeepgramProvider from './deepgramprovider.js';
import CartesiaProvider from './cartesiaprovider.js';
import GoogleLyriaProvider from './googlelyriaprovider.js';
import AmbienceFoleyProvider from './ambiencefoleyprovider.js';

import { MODEL_REGISTRY, getModelsForModality, findModelById } from './registry.js';
import providerHealth from './health.js';
import { isTierEligible } from './capabilities.js';
import { estimateProviderCostUsd } from './cost.js';

export const providers: Record<string, any> = {
    // Text
    gemini: new GeminiProvider(),
    openai: new OpenAIProvider(),
    gpt: new OpenAIProvider(),
    deepseek: new DeepSeekProvider(),
    
    // Aliases for tier-specific model IDs
    'deepseek-v4-flash': new DeepSeekProvider(),
    'deepseek-v3': new DeepSeekProvider(),
    'deepseek-chat': new DeepSeekProvider(),
    'gemini-flash': new GeminiProvider(),
    'gemini-2.5-flash': new GeminiProvider(),
    'gemini-flash-lite': new GeminiProvider(),
    'gemini-2.5-flash-lite': new GeminiProvider(),
    'gemini-pro': new GeminiProvider(),
    'gpt-5-nano': new OpenAIProvider(),
    'claude-sonnet': new OpenAIProvider(),
    'gpt-5.5': new OpenAIProvider(),
    
    // Image
    stability: new StabilityProvider(),
    flux: new FluxProvider(),
    'flux-schnell': new FalProvider(),
    'flux-2-pro': new FalProvider(),
    'flux2-pro': new FalProvider(),
    'fal-flux-2-pro': new FalProvider(),
    'flux-dev': new FluxProvider(),
    'flux-pro': new FluxProvider(),
    sdxl: new StabilityProvider(),
    'sdxl-turbo': new StabilityProvider(),
    'gpt-image': new OpenAIProvider(),
    'dall-e-3': new OpenAIProvider(),
    'dall-e-2': new OpenAIProvider(),
    'dall-e': new OpenAIProvider(),
    'openai-image': new OpenAIProvider(),
    ideogram: new IdeogramProvider(),
    recraft: new RecraftProvider(),
    'recraft-v3': new RecraftProvider(),
    midjourney: new MidjourneyProvider(),
    seedream: new SeedreamProvider(),
    fal: new FalProvider(),
    replicate: new ReplicateProvider(),
    topaz: new TopazProvider(),
    
    // Video
    kling: new KlingProvider(),
    'kling-standard': new KlingProvider(),
    'kling-pro': new KlingProvider(),
    runway: new RunwayProvider(),
    'gen4.5': new RunwayProvider(),
    'gen-4.5': new RunwayProvider(),
    'gen3': new RunwayProvider(),
    'gen-3': new RunwayProvider(),
    wan: new WanProvider(),
    'wan-2.1': new WanProvider(),
    'wan-2.1-pro': new WanProvider(),
    minimax: new MinimaxProvider(),
    hailuo: new MinimaxProvider(),
    googleveo: new GoogleVeoProvider(),
    veo: new GoogleVeoProvider(),
    seedreamVideo: new SeedreamProvider(),
    seedance: new SeedreamProvider(),
    pika: new PikaProvider(),
    'pika-2.0': new PikaProvider(),
    luma: new LumaProvider(),
    'luma-ray-2': new LumaProvider(),
    
    // Audio, Music, Speech, SFX
    elevenlabs: new ElevenLabsProvider(),
    suno: new SunoProvider(),
    freesound: new StabilityProvider(),
    deepgram: new DeepgramProvider(),
    'deepgram-aura': new DeepgramProvider(),
    cartesia: new CartesiaProvider(),
    'cartesia-sonic': new CartesiaProvider(),
    'google-lyria': new GoogleLyriaProvider(),
    lyria: new GoogleLyriaProvider(),
    musicfx: new GoogleLyriaProvider(),
    'ambience-foley': new AmbienceFoleyProvider(),
    ambience: new AmbienceFoleyProvider(),
    foley: new AmbienceFoleyProvider()
};

export const MODEL_ALIASES = {
    // Video
    'gen4.5': 'runway',
    'gen-4.5': 'runway',
    'gen4': 'runway',
    'gen-4': 'runway',
    'gen3': 'runway',
    'gen-3': 'runway',
    'runway-gen3': 'runway',
    'kling': 'kling-standard',
    'wan': 'wan-2.1',
    'veo-2': 'veo',
    'google-veo': 'veo',
    'minimax-video': 'minimax',
    'hailuo': 'minimax',
    'pika': 'pika-2.0',
    'luma': 'luma-ray-2',
    'dream-machine': 'luma-ray-2',
    // Image
    'flux': 'flux-schnell',
    'flux2': 'flux-2-pro',
    'sdxl': 'sdxl-turbo',
    'dalle': 'dall-e-3',
    'dall-e': 'dall-e-3',
    'dalle-3': 'dall-e-3',
    'recraft': 'recraft-v3',
    // Audio / Music / SFX
    'aura': 'deepgram-aura',
    'sonic': 'cartesia-sonic',
    'lyria': 'google-lyria',
    'musicfx': 'google-lyria'
};

const DEFAULT_CHAT_PROVIDER = process.env.DEFAULT_CHAT_PROVIDER || 'gemini-flash-lite';
const CHAT_FALLBACK_PROVIDER = process.env.CHAT_FALLBACK_PROVIDER || 'gemini-2.5-flash-lite';

/**
 * Intelligent Dynamic Model and Provider Selector
 * 
 * Evaluates user tier entitlements, task compatibility, provider health,
 * quality requirements, latency, and cost to select the optimal model & provider.
 */
export function selectBestProvider(options: Record<string, any> = {}) {
    const {
        modality = 'image',
        task = 'text-to-image',
        user = {},
        quality = 'standard',
        requestedModel,
        mode = 'auto'
    } = options;

    const userTier = (
        user.tier || 
        user.subscription_tier || 
        user.plan || 
        (user.role === 'admin' ? 'admin' : null) || 
        'free'
    ).toLowerCase();

    const models = getModelsForModality(modality) as Record<string, any>;
    const aliases = MODEL_ALIASES as Record<string, string>;
    const providerMap = providers as Record<string, any>;

    // Resolve model aliases
    let targetModel = requestedModel;
    if (targetModel && aliases[targetModel]) {
        targetModel = aliases[targetModel];
    }

    const isExplicitModel = Boolean(targetModel && targetModel !== 'auto');
    const isManualMode = mode === 'manual' || isExplicitModel;

    // ── 1. Manual Mode: User explicitly requested a specific model ──
    if (isManualMode && isExplicitModel) {
        let candidate = models[targetModel] || findModelById(targetModel);
        if (!candidate && targetModel) {
            const alias = aliases[targetModel.toLowerCase()];
            if (alias) {
                candidate = models[alias] || findModelById(alias);
            }
        }

        if (candidate) {
            const isEligible = user.role === 'admin' || isTierEligible(userTier, modality, candidate.capability);
            if (isEligible) {
                const isHealthy = providerHealth.isHealthy(candidate.provider);
                return {
                    model: candidate,
                    providerInstance: providerMap[candidate.provider] || providerMap[candidate.id] || providerMap.fal,
                    isHealthy,
                    fallbackChain: candidate.fallback || []
                };
            }
            console.warn(`[DynamicRouter] Model '${targetModel}' requires '${candidate.capability}' tier, user is '${userTier}'. Falling back to optimal candidate.`);
        } else {
            console.warn(`[DynamicRouter] Model '${requestedModel}' not found for ${modality}. Falling back to optimal candidate.`);
        }
    }

    // ── 2. Auto Mode: Select best available model based on tier & requirements ──
    const eligibleCandidates: any[] = [];

    for (const [modelId, meta] of Object.entries(models)) {
        // Check tier capability (admin always eligible)
        if (user.role !== 'admin' && !isTierEligible(userTier, modality, meta.capability)) continue;
        // Check task support
        if (meta.supportedTasks?.length && !meta.supportedTasks.includes(task)) continue;

        const isHealthy = providerHealth.isHealthy(meta.provider);
        const healthScore = isHealthy ? 100 : 0;
        const qualityScore = (meta.quality || 3) * 15;
        const latencyScore = Math.max(0, 50 - ((meta.latencyMs || 2000) / 100));
        const costPenalty = (meta.cost || 2) * 5;
        const totalScore = healthScore + qualityScore + latencyScore - costPenalty;

        eligibleCandidates.push({
            model: meta,
            providerInstance: providerMap[meta.provider] || providerMap[modelId] || providerMap.fal,
            score: totalScore,
            isHealthy,
            fallbackChain: meta.fallback || []
        });
    }

    if (eligibleCandidates.length === 0) {
        const defaultKey = Object.keys(models)[0] || '';
        const defaultMeta = models[defaultKey] || { id: defaultKey, provider: modality === 'video' ? 'runway' : 'fal' };
        return {
            model: defaultMeta,
            providerInstance: providers[defaultMeta.provider] || providers.fal,
            isHealthy: true,
            fallbackChain: []
        };
    }

    // Sort descending by score
    eligibleCandidates.sort((a, b) => b.score - a.score);
    return eligibleCandidates[0];
}

/**
 * Execute with Automatic Circuit Breaker & Fallback Chain
 */
export async function executeWithFallback(selection: any, executeFn: any, fallbackContext: Record<string, any> = {}) {
    const primary = selection.model;
    const providerName = primary.provider;
    const startTime = Date.now();

    try {
        const result = await executeFn(selection.providerInstance, primary);
        const latency = Date.now() - startTime;
        providerHealth.recordSuccess(providerName, latency);
        return {
            ...result,
            selectedModel: primary.id,
            provider: providerName,
            latencyMs: latency
        };
    } catch (primaryError: any) {
        const latency = Date.now() - startTime;
        providerHealth.recordFailure(providerName, primaryError);
        console.warn(`⚠️ [DynamicRouter] Primary provider ${providerName} (${primary.id}) failed: ${primaryError.message}. Attempting fallback chain...`);

        // Attempt fallbacks
        const fallbacks = selection.fallbackChain || [];
        for (const fallbackModelId of fallbacks) {
            const fallbackMeta = findModelById(fallbackModelId);
            if (!fallbackMeta) continue;

            const fallbackProviderInstance = providers[fallbackMeta.provider] || providers[fallbackModelId];
            if (!fallbackProviderInstance) continue;

            try {
                console.log(`🔄 [DynamicRouter] Trying fallback model: ${fallbackMeta.id} (${fallbackMeta.provider})`);
                const fbStartTime = Date.now();
                const fbResult = await executeFn(fallbackProviderInstance, fallbackMeta);
                const fbLatency = Date.now() - fbStartTime;
                providerHealth.recordSuccess(fallbackMeta.provider, fbLatency);

                return {
                    ...fbResult,
                    selectedModel: fallbackMeta.id,
                    provider: fallbackMeta.provider,
                    latencyMs: fbLatency,
                    fallbackApplied: true,
                    originalError: primaryError.message
                };
            } catch (fbError: any) {
                providerHealth.recordFailure(fallbackMeta.provider, fbError);
                console.warn(`⚠️ [DynamicRouter] Fallback provider ${fallbackMeta.provider} also failed: ${fbError.message}`);
            }
        }

        // If all live video providers failed, activate resilient video fallback
        if (fallbackContext.modality === 'video' || primary.modality === 'video') {
            console.warn(`⚠️ [DynamicRouter] All live video providers failed (${primaryError.message}). Activating safe video fallback.`);
            const sim = providers.runway.simulateVideo(fallbackContext.prompt || '');
            return {
                ...sim,
                url: sim.url || 'https://www.w3schools.com/html/mov_bbb.mp4',
                selectedModel: 'simulated-video',
                provider: 'runway',
                fallbackApplied: true,
                originalError: primaryError.message
            };
        }

        // If all live image providers failed, activate resilient image fallback (Pollinations AI)
        if (fallbackContext.modality === 'image' || primary.modality === 'image' || primary.provider === 'fal' || primary.provider === 'stability') {
            console.warn(`⚠️ [DynamicRouter] All live image providers failed (${primaryError.message}). Activating resilient fallback image generation.`);
            const promptText = fallbackContext.prompt || 'cinematic storyboard shot';
            const seed = Math.floor(Math.random() * 1000000);
            const encoded = encodeURIComponent(promptText.slice(0, 300));
            const fallbackUrl = `https://image.pollinations.ai/prompt/${encoded}?width=1280&height=720&nologo=true&seed=${seed}`;
            return {
                url: fallbackUrl,
                imageUrl: fallbackUrl,
                selectedModel: 'pollinations-flux',
                provider: 'pollinations',
                fallbackApplied: true,
                originalError: primaryError.message
            };
        }

        // If all fallbacks failed, throw the primary error
        throw primaryError;
    }
}

/**
 * Dynamic Call Image
 * Supports both unified options object: callImage({ user, prompt, quality, ... })
 * and legacy arguments: callImage(providerName, prompt, options)
 */
export async function callImage(optionsOrProvider: any, prompt?: any, options: Record<string, any> = {}) {
    // Detect calling style
    let normalized: Record<string, any> = {};
    if (typeof optionsOrProvider === 'object' && optionsOrProvider !== null && !prompt) {
        normalized = optionsOrProvider;
    } else {
        normalized = {
            ...options,
            requestedModel: typeof optionsOrProvider === 'string' ? optionsOrProvider : options.model,
            prompt: prompt || optionsOrProvider?.prompt,
            mode: optionsOrProvider ? 'manual' : 'auto'
        };
    }

    const reqModel = normalized.requestedModel || normalized.model;
    const isExplicit = Boolean(reqModel && reqModel !== 'auto');

    const selection = selectBestProvider({
        modality: 'image',
        task: normalized.task || 'text-to-image',
        user: normalized.user || {},
        quality: normalized.quality || 'standard',
        requestedModel: reqModel,
        mode: normalized.mode || (isExplicit ? 'manual' : 'auto')
    });

    const execution = await executeWithFallback(selection, async (providerInst: any, modelMeta: any) => {
        if (providerInst?.generateImageResult) {
            return await providerInst.generateImageResult(normalized.prompt, {
                ...normalized,
                model: modelMeta.id
            });
        }
        if (providerInst?.generateImage) {
            const url = await providerInst.generateImage(normalized.prompt, {
                ...normalized,
                model: modelMeta.id
            });
            return {
                url,
                model: modelMeta.id,
                provider: modelMeta.provider
            };
        }
        // Fallback to fal
        const url = await providers.fal.generateImage(normalized.prompt, normalized);
        return { url, model: modelMeta.id, provider: 'fal' };
    }, { modality: 'image', prompt: normalized.prompt });

    return execution.url || execution.imageUrl || execution;
}

/**
 * Detailed image generation with full metadata
 */
export async function callImageDetailed(optionsOrProvider: any, prompt?: any, options: Record<string, any> = {}) {
    let normalized: Record<string, any> = {};
    if (typeof optionsOrProvider === 'object' && optionsOrProvider !== null && !prompt) {
        normalized = optionsOrProvider;
    } else {
        normalized = {
            ...options,
            requestedModel: typeof optionsOrProvider === 'string' ? optionsOrProvider : options.model,
            prompt: prompt || optionsOrProvider?.prompt
        };
    }

    const reqModel = normalized.requestedModel || normalized.model;
    const isExplicit = Boolean(reqModel && reqModel !== 'auto');

    const selection = selectBestProvider({
        modality: 'image',
        task: normalized.task || 'text-to-image',
        user: normalized.user || {},
        quality: normalized.quality || 'standard',
        requestedModel: reqModel,
        mode: normalized.mode || (isExplicit ? 'manual' : 'auto')
    });

    return await executeWithFallback(selection, async (providerInst: any, modelMeta: any) => {
        if (providerInst?.generateImageResult) {
            return await providerInst.generateImageResult(normalized.prompt, {
                ...normalized,
                model: modelMeta.id
            });
        }
        const url = await providerInst.generateImage(normalized.prompt, normalized);
        return {
            imageUrl: url,
            model: modelMeta.id,
            provider: modelMeta.provider
        };
    });
}

/**
 * Dynamic Call Video
 */
export async function callVideo(optionsOrProvider: any, prompt?: any, options: Record<string, any> = {}) {
    let normalized: Record<string, any> = {};
    if (typeof optionsOrProvider === 'object' && optionsOrProvider !== null && !prompt) {
        normalized = optionsOrProvider;
    } else {
        normalized = {
            ...options,
            requestedModel: typeof optionsOrProvider === 'string' ? optionsOrProvider : options.model,
            prompt: prompt || optionsOrProvider?.prompt
        };
    }

    const reqModel = normalized.requestedModel || normalized.model;
    const isExplicit = Boolean(reqModel && reqModel !== 'auto');

    const selection = selectBestProvider({
        modality: 'video',
        task: normalized.task || (normalized.imageUrl ? 'image-to-video' : 'text-to-video'),
        user: normalized.user || {},
        quality: normalized.quality || 'standard',
        requestedModel: reqModel,
        mode: normalized.mode || (isExplicit ? 'manual' : 'auto')
    });

    const execution = await executeWithFallback(selection, async (providerInst: any, modelMeta: any) => {
        if (providerInst?.generateVideo) {
            return await providerInst.generateVideo(normalized.prompt, {
                ...normalized,
                model: modelMeta.id
            });
        }
        return await providers.wan.generateVideo(normalized.prompt, normalized);
    }, { modality: 'video', prompt: normalized.prompt });

    return execution;
}

/**
 * Dynamic Call Voice / TTS
 */
export async function callVoice(optionsOrProvider: any, text?: any, voiceId?: any, options: Record<string, any> = {}) {
    let normalized: Record<string, any> = {};
    if (typeof optionsOrProvider === 'object' && optionsOrProvider !== null && !text) {
        normalized = optionsOrProvider;
    } else {
        normalized = {
            ...options,
            requestedModel: typeof optionsOrProvider === 'string' ? optionsOrProvider : options.model,
            text: text || optionsOrProvider?.text,
            voiceId: voiceId || options.voiceId
        };
    }

    const selection = selectBestProvider({
        modality: 'audio',
        task: 'text-to-speech',
        user: normalized.user || {},
        quality: normalized.quality || 'hd',
        requestedModel: normalized.requestedModel || normalized.model,
        mode: normalized.mode || 'auto'
    });

    return await executeWithFallback(selection, async (providerInst: any, modelMeta: any) => {
        if (providerInst?.generateSpeech) {
            return await providerInst.generateSpeech(normalized.text, normalized.voiceId, normalized);
        }
        return await providers.elevenlabs.generateSpeech(normalized.text, normalized.voiceId, normalized);
    });
}

export async function listProviderVoices(providerName = 'elevenlabs', options: Record<string, any> = {}) {
    const provider = providers[providerName] || providers.elevenlabs;
    if (provider && typeof provider.listVoices === 'function') {
        return await provider.listVoices(options);
    }
    return [];
}

export async function callVoiceDesign(options: Record<string, any> = {}) {
    const provider = providers.elevenlabs;
    if (provider && typeof provider.voiceDesign === 'function') {
        return await provider.voiceDesign(options);
    }
    throw new Error('Voice design provider not available');
}

export async function callSpeechToSpeech(voiceId: any, audioBuffer: any, options: Record<string, any> = {}) {
    const provider = providers.elevenlabs;
    if (provider && typeof provider.speechToSpeech === 'function') {
        return await provider.speechToSpeech(voiceId, audioBuffer, options);
    }
    throw new Error('Speech to speech provider not available');
}

export async function callIsolateAudio(audioBuffer: any) {
    const provider = providers.elevenlabs;
    if (provider && typeof provider.isolateAudio === 'function') {
        return await provider.isolateAudio(audioBuffer);
    }
    throw new Error('Audio isolation provider not available');
}

/**
 * Dynamic Call Music
 */
export async function callMusic(optionsOrProvider: any, prompt: any, options: Record<string, any> = {}) {
    let normalized: Record<string, any> = {};
    if (typeof optionsOrProvider === 'object' && optionsOrProvider !== null && !prompt) {
        normalized = optionsOrProvider;
    } else {
        normalized = {
            ...options,
            prompt: prompt || optionsOrProvider?.prompt
        };
    }

    const selection = selectBestProvider({
        modality: 'audio',
        task: 'music-generation',
        user: normalized.user || {},
        quality: normalized.quality || 'standard',
        mode: 'auto'
    });

    return await executeWithFallback(selection, async (providerInst: any, modelMeta: any) => {
        if (providerInst && providerInst.constructor?.prototype?.hasOwnProperty('generateMusic')) {
            return await providerInst.generateMusic(normalized.prompt, normalized);
        }
        return await providers.suno.generateMusic(normalized.prompt, normalized);
    });
}

/**
 * Dynamic Call Sound Effects
 */
export async function callSoundEffect(promptOrProvider: any, optionsOrPrompt: any = {}, maybeOptions: Record<string, any> = {}) {
    const prompt = typeof optionsOrPrompt === 'string' ? optionsOrPrompt : promptOrProvider;
    const options = typeof optionsOrPrompt === 'string' ? maybeOptions : optionsOrPrompt;
    try {
        if (typeof providers['ambience-foley']?.generateFoley === 'function') {
            return await providers['ambience-foley'].generateFoley(prompt, options);
        }
        if (providers.elevenlabs?.generateSoundEffect) {
            return await providers.elevenlabs.generateSoundEffect(prompt, options);
        }
    } catch (err: any) {
        console.warn('[DynamicRouter] SoundEffect failed:', err.message);
    }
    return { url: '', provider: 'system' };
}

/**
 * Dynamic Call Ambience
 */
export async function callAmbience(prompt: any, options: Record<string, any> = {}) {
    const provider = providers['ambience-foley'] || providers.elevenlabs;
    if (provider?.generateAmbience) {
        return await provider.generateAmbience(prompt, options);
    }
    return await callSoundEffect(prompt, options);
}

/**
 * Dynamic Call Foley
 */
export async function callFoley(prompt: any, options: Record<string, any> = {}) {
    const provider = providers['ambience-foley'] || providers.elevenlabs;
    if (provider?.generateFoley) {
        return await provider.generateFoley(prompt, options);
    }
    return await callSoundEffect(prompt, options);
}

/**
 * Dynamic Call Upscale
 */
export async function callUpscale(imageUrl: any, scale = 2, options: Record<string, any> = {}) {
    const provider = providers.stability || providers.fal;
    if (provider?.upscaleImage) {
        return await (provider.upscaleImage as any)(imageUrl, scale, options);
    }
    return imageUrl;
}

/**
 * Dynamic Call Inpaint
 */
export async function callInpaint(imageUrl: any, maskUrl: any, prompt: any, options: Record<string, any> = {}) {
    const provider = providers.fal || providers.stability;
    if (provider?.inpaintImage) {
        return await provider.inpaintImage(imageUrl, maskUrl, prompt, options);
    }
    return imageUrl;
}

export async function callEditImage(providerName = 'fal', imageUrl: any, prompt: any, options: Record<string, any> = {}) {
    const provider = providers[providerName] || providers.fal || providers.stability;
    if (provider && typeof provider.editImage === 'function') {
        return await provider.editImage(imageUrl, prompt, options);
    }
    throw new Error(`Provider ${providerName} does not support editImage`);
}

export async function callInpaintImage(providerName = 'fal', imageUrl: any, maskUrl: any, prompt: any, options: Record<string, any> = {}) {
    const provider = providers[providerName] || providers.fal || providers.stability;
    if (provider && typeof provider.inpaintImage === 'function') {
        return await provider.inpaintImage(imageUrl, maskUrl, prompt, options);
    }
    throw new Error(`Provider ${providerName} does not support inpaintImage`);
}

export async function callRelightImage(providerName = 'fal', imageUrl: any, options: Record<string, any> = {}) {
    const provider = providers[providerName] || providers.fal;
    if (provider && typeof provider.relightImage === 'function') {
        return await provider.relightImage(imageUrl, options);
    }
    throw new Error(`Provider ${providerName} does not support relightImage`);
}

export async function callSegmentImage(providerName = 'fal', imageUrl: any, options: Record<string, any> = {}) {
    const provider = providers[providerName] || providers.fal;
    if (provider && typeof provider.segmentImage === 'function') {
        return await provider.segmentImage(imageUrl, options);
    }
    throw new Error(`Provider ${providerName} does not support segmentImage`);
}

/**
 * Call 3D Model Generation
 */
export async function call3D(providerName = 'fal', imageUrl: any, options: Record<string, any> = {}) {
    const provider = providers[providerName] || providers.fal;
    if (provider && typeof provider.generate3D === 'function') {
        return await provider.generate3D(imageUrl, options);
    }
    return { url: imageUrl, model3d: null };
}

/**
 * Call AI Text / Chat
 */
export async function callAI(promptOrOptions: any, options: any = {}, ..._rest: any[]) {
    let prompt = '';
    let opts: Record<string, any> = {};
    if (typeof promptOrOptions === 'object' && promptOrOptions !== null) {
        opts = promptOrOptions;
        prompt = opts.prompt || opts.message;
    } else {
        prompt = promptOrOptions;
        opts = (typeof options === 'object' && options !== null) ? options : {};
    }

    const selection = selectBestProvider({
        modality: 'chat',
        task: opts.task || 'chat',
        user: opts.user || {},
        quality: opts.quality || 'standard',
        requestedModel: opts.model,
        mode: opts.mode || (opts.model ? 'manual' : 'auto')
    });

    return await executeWithFallback(selection, async (providerInst: any, modelMeta: any) => {
        if (providerInst?.generateChatResponse) {
            return await providerInst.generateChatResponse(prompt, opts);
        }
        if (providerInst?.callAI) {
            return await providerInst.callAI(prompt, opts);
        }
        if (providerInst?.generateCompletion) {
            return await providerInst.generateCompletion(prompt, opts);
        }
        if (providers.gemini?.generateChatResponse) {
            return await providers.gemini.generateChatResponse(prompt, opts);
        }
        if (providers.gemini?.generateCompletion) {
            return await providers.gemini.generateCompletion(prompt, opts);
        }
        if (providers.gemini?.callAI) {
            return await providers.gemini.callAI(prompt, opts);
        }
        throw new Error('No supported chat or completion method found on provider');
    });
}

// Backward compatibility aliases
export const call3DModel = async (providerName: any, imageUrl?: any) => call3D(providerName, imageUrl);
export const call3DModelDetailed = async (providerName: any, imageUrl?: any, options: Record<string, any> = {}) => call3D(providerName, imageUrl, options);
export const resolveModel = (name: any) => name;
export const getAllProviders = () => Object.keys(providers);
export const getConfiguredProviders = () => Object.keys(providers);

export default {
    providers,
    selectBestProvider,
    executeWithFallback,
    callImage,
    callImageDetailed,
    callVideo,
    callVoice,
    callMusic,
    callSoundEffect,
    callAmbience,
    callFoley,
    callUpscale,
    callSegmentImage,
    callInpaint,
    call3D,
    callAI,
    resolveModel,
    getAllProviders,
    getConfiguredProviders
};
