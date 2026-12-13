/**
 * Sceneity AI Agent & Model Router Architecture
 * The intelligence layer connecting Storyboard, Flow, Assets, and Timeline.
 */

// 1. Specialized Agents Registry
export const AGENT_REGISTRY = {
    director: {
        id: 'director',
        name: 'AI Director',
        badge: '🎬',
        title: 'Executive Film Director',
        description: 'Orchestrates the entire vision, sequence pacing, cinematic language, and pipeline handoffs.',
        capabilities: ['story_structure', 'scene_structure', 'shot_selection', 'pacing', 'cinematic_language', 'visual_decisions']
    },
    screenwriter: {
        id: 'screenwriter',
        name: 'Screenwriter Agent',
        badge: '✍️',
        title: 'Narrative Architect',
        description: 'Generates dramatic screenplay beats, naturalistic dialogue, emotional character arcs, and scene descriptions.',
        capabilities: ['story', 'screenplay', 'dialogue', 'character_arcs', 'scene_descriptions', 'rewriting']
    },
    cinematographer: {
        id: 'cinematographer',
        name: 'Cinematography Agent',
        badge: '📷',
        title: 'Director of Photography (DP)',
        description: 'Determines optical physics, lens selection, sensor format, 3-point key/fill/rim lighting, and camera motion.',
        capabilities: ['shot_size', 'lens', 'camera_movement', 'composition', 'lighting', 'focus', 'exposure']
    },
    performance: {
        id: 'performance',
        name: 'Performance Agent',
        badge: '🎭',
        title: 'Actor Performance Coach',
        description: 'Directs character micro-expressions, eyelines, gestures, bodily posture, and vocal delivery cadence.',
        capabilities: ['character_emotion', 'pose', 'acting', 'facial_expression', 'body_movement', 'dialogue_delivery']
    },
    art_director: {
        id: 'art_director',
        name: 'Art Director Agent',
        badge: '🎨',
        title: 'Production Designer',
        description: 'Enforces unified visual style, color palettes, prop textures, costume states, and environment atmosphere.',
        capabilities: ['visual_style', 'color_palette', 'production_design', 'props', 'environment', 'costumes']
    },
    video_director: {
        id: 'video_director',
        name: 'Video Director Agent',
        badge: '🎥',
        title: 'Motion & Trajectory Supervisor',
        description: 'Translates storyboard frames into dynamic video motion vectors, camera speed, and start/end temporal keyframes.',
        capabilities: ['motion_vectors', 'camera_trajectory', 'start_end_frames', 'motion_intensity', 'video_prompt']
    },
    audio_director: {
        id: 'audio_director',
        name: 'Audio Director Agent',
        badge: '🔊',
        title: 'Sound Designer & Music Supervisor',
        description: 'Scores cinematic ambience, orchestrates orchestral/synth musical cues, Foley SFX, and ElevenLabs lip-sync voices.',
        capabilities: ['dialogue_tts', 'music_score', 'foley_sfx', 'spatial_ambience', 'voice_timbre', 'lip_sync']
    },
    continuity: {
        id: 'continuity',
        name: 'Continuity Agent',
        badge: '🔄',
        title: 'Script Supervisor & Continuity Sentinel',
        description: 'Guarantees character wardrobe states, physical scars, spatial 180° axis of action, and lighting continuity.',
        capabilities: ['character_consistency', 'costume_tracking', 'location_persistence', 'props_continuity', '180_rule']
    },
    quality: {
        id: 'quality',
        name: 'Quality Assurance Agent',
        badge: '🧪',
        title: 'Neural QC & Self-Healing Sentinel',
        description: 'Scans for facial distortions, anatomical anomalies, flickering artifacts, and automatically triggers self-healing.',
        capabilities: ['face_fidelity', 'hand_anatomy', 'motion_blur_check', 'temporal_coherence', 'self_healing']
    },
    editor: {
        id: 'editor',
        name: 'Editor Agent',
        badge: '✂️',
        title: 'Master Film Editor',
        description: 'Assembles takes onto the timeline with rhythmic cuts, J-cuts/L-cuts, beat matching, and seamless scene transitions.',
        capabilities: ['shot_selection', 'cut_timing', 'rhythm_pacing', 'transitions', 'audio_sync', 'rough_cut']
    }
};

// 2. Multi-Model Provider Registry with Pricing, Speed, and Quality Ratings
export const MODEL_CATALOG = {
    image: [
        {
            id: 'flux-2-pro',
            provider: 'fal',
            name: 'FLUX.2 Pro (Ultra Cinematic)',
            quality: 9.8,
            speed: 'Medium',
            costInr: 4.5,
            credits: 15,
            resolution: 'Up to 4K',
            recommendedFor: 'Photoreal cinematic characters and complex lighting',
            bestFor: ['cinematic', 'portrait', 'lighting']
        },
        {
            id: 'midjourney-v6',
            provider: 'midjourney',
            name: 'Midjourney v6.1 (Photorealism)',
            quality: 9.6,
            speed: 'Medium',
            costInr: 6.0,
            credits: 20,
            resolution: '2K',
            recommendedFor: 'Artistic production design and mood boards',
            bestFor: ['concept_art', 'artistic', 'world_bible']
        },
        {
            id: 'flux-schnell',
            provider: 'fal',
            name: 'FLUX Schnell (Turbo Draft)',
            quality: 8.4,
            speed: 'Ultra Fast',
            costInr: 1.2,
            credits: 5,
            resolution: '1080p',
            recommendedFor: 'Rapid storyboard sketching and rough draft passes',
            bestFor: ['draft', 'fast_previs']
        },
        {
            id: 'dall-e-3',
            provider: 'openai',
            name: 'DALL-E 3 (High Prompt Adherence)',
            quality: 8.9,
            speed: 'Fast',
            costInr: 3.8,
            credits: 12,
            resolution: '1024x1024 / 1792x1024',
            recommendedFor: 'Complex spatial props and specific text signage',
            bestFor: ['exact_props', 'signage']
        }
    ],
    video: [
        {
            id: 'kling-v1.5-pro',
            provider: 'kling',
            name: 'Kling 1.5 Pro (High Motion & Dynamics)',
            quality: 9.5,
            speed: 'Slow',
            costInr: 28.0,
            credits: 95,
            maxDuration: '10s',
            resolution: '1080p / 4K',
            recommendedFor: 'Dynamic camera tracking, vehicle chases, and natural physics',
            bestFor: ['action', 'camera_moves', 'physics']
        },
        {
            id: 'runway-gen3-alpha',
            provider: 'runway',
            name: 'Runway Gen-3 Alpha (Cinematic Hollywood)',
            quality: 9.6,
            speed: 'Medium',
            costInr: 32.0,
            credits: 110,
            maxDuration: '10s',
            resolution: '1080p',
            recommendedFor: 'Subtle human expressions, cinematic atmosphere, and lighting shifts',
            bestFor: ['cinematic', 'expressions', 'atmosphere']
        },
        {
            id: 'wan-2.1',
            provider: 'wan',
            name: 'Wan 2.1 (Best Cost-to-Quality Balance)',
            quality: 9.1,
            speed: 'Fast',
            costInr: 14.0,
            credits: 50,
            maxDuration: '5s',
            resolution: '720p / 1080p',
            recommendedFor: 'High-throughput scene sequences with consistent motion',
            bestFor: ['cost_efficient', 'balanced']
        },
        {
            id: 'minimax-video-01',
            provider: 'minimax',
            name: 'MiniMax Hailuo-01 (High Coherence)',
            quality: 9.2,
            speed: 'Medium',
            costInr: 18.0,
            credits: 65,
            maxDuration: '6s',
            resolution: '1080p',
            recommendedFor: 'Complex human character interactions and choreography',
            bestFor: ['human_coherence', 'acting']
        }
    ],
    audio: [
        {
            id: 'elevenlabs-multilingual-v2',
            provider: 'elevenlabs',
            name: 'ElevenLabs Voice Engine v2',
            quality: 9.9,
            speed: 'Fast',
            costInr: 3.5,
            credits: 10,
            type: 'voice',
            recommendedFor: 'Hollywood grade emotion-driven character dialogue & whispering',
            bestFor: ['dialogue', 'lip_sync']
        },
        {
            id: 'suno-v3.5',
            provider: 'suno',
            name: 'Suno Film Score v3.5',
            quality: 9.4,
            speed: 'Fast',
            costInr: 7.0,
            credits: 25,
            type: 'music',
            recommendedFor: 'Full orchestral, ambient drone, or synthwave cinematic scores',
            bestFor: ['cinematic_score', 'background_music']
        },
        {
            id: 'elevenlabs-sfx',
            provider: 'elevenlabs',
            name: 'ElevenLabs Neural Sound Effects (SFX)',
            quality: 9.2,
            speed: 'Fast',
            costInr: 2.5,
            credits: 8,
            type: 'sfx',
            recommendedFor: 'Footsteps on wet asphalt, tire screeches, thunder, gunshots',
            bestFor: ['foley', 'ambience']
        }
    ]
};

// 3. Smart Model Router Recommendation Engine
export function routeTaskModel({ modality, criteria = {}, routingMode = 'auto' }: any) {
    const models = (MODEL_CATALOG as Record<string, any[]>)[modality] || [];
    if (!models.length) return null;

    if (routingMode === 'auto') {
        // Balances highest quality with verified reliability
        return [...models].sort((a, b) => b.quality - a.quality)[0];
    }

    if (criteria.prioritize === 'cost') {
        return [...models].sort((a, b) => a.costInr - b.costInr)[0];
    }

    if (criteria.prioritize === 'speed') {
        return models.find( (m: any) => m.speed.toLowerCase().includes('fast')) || models[0];
    }

    return models[0];
}

// 4. Cost Estimation Helper
export function estimateShotProductionCost({
    hasImage = true,
    hasVideo = true,
    hasAudio = true,
    takes = 1,
    imageModel = 'flux-2-pro',
    videoModel = 'wan-2.1',
    audioModel = 'elevenlabs-multilingual-v2'
}) {
    const imgM = MODEL_CATALOG.image.find(m => m.id === imageModel) || MODEL_CATALOG.image[0]!;
    const vidM = MODEL_CATALOG.video.find(m => m.id === videoModel) || MODEL_CATALOG.video[0]!;
    const audM = MODEL_CATALOG.audio.find(m => m.id === audioModel) || MODEL_CATALOG.audio[0]!;

    const imageCost = hasImage ? imgM.costInr : 0;
    const videoCost = hasVideo ? vidM.costInr : 0;
    const audioCost = hasAudio ? audM.costInr : 0;
    const upscaleCost = 4.0;

    const singleTakeCost = imageCost + videoCost + audioCost + (hasVideo ? upscaleCost : 0);
    const totalCost = singleTakeCost * takes;

    const singleTakeCredits = (hasImage ? imgM.credits : 0) + (hasVideo ? vidM.credits : 0) + (hasAudio ? audM.credits : 0) + (hasVideo ? 15 : 0);
    const totalCredits = singleTakeCredits * takes;

    return {
        imageCost,
        videoCost,
        audioCost,
        upscaleCost: hasVideo ? upscaleCost : 0,
        singleTakeCost: Math.round(singleTakeCost * 10) / 10,
        totalCost: Math.round(totalCost * 10) / 10,
        singleTakeCredits,
        totalCredits,
        models: {
            image: imgM,
            video: vidM,
            audio: audM
        }
    };
}
