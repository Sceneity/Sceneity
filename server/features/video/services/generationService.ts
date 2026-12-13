import { callVideo, callAI } from '../../../providers/router.js';

export const CAMERA_MOTION_MAP: Record<string, string> = {
    'none': '',
    'pan-left': 'smooth pan left camera movement',
    'pan-right': 'smooth pan right camera movement',
    'tilt-up': 'slow tilt up camera movement revealing scene',
    'tilt-down': 'dramatic tilt down camera movement',
    'zoom-in': 'cinematic slow zoom in, focus pull',
    'zoom-out': 'smooth pull-back zoom out establishing shot',
    'roll-cw': 'cinematic clockwise barrel roll rotation',
    'roll-ccw': 'counter-clockwise roll rotation',
    'orbit': '360 degree smooth orbit camera rotation around central subject',
    'drone': 'sweeping aerial FPV drone flyover shot, high altitude panoramic perspective',
    'dolly-zoom': 'vertigo dolly zoom effect, warping background depth of field',
    'crane': 'crane boom shot rising smoothly over the scene',
    'tracking': 'smooth tracking shot following subject forward',
    'static': 'locked-off tripod, static composition, minimal camera movement',
    'first-person': 'immersive first-person POV perspective with natural movement',
};

export const MOTION_MAP: Record<string, string> = {
    'cinematic': 'cinematic lighting, dramatic atmosphere, subtle film grain, 35mm anamorphic lens, 8k resolution',
    'slow-motion': 'ultra slow motion, 120fps, high temporal clarity, fluid motion, hyper-detailed',
    'drone': 'aerial drone flyover, sweeping landscape, majestic panoramic view, 4k ultra-detailed',
    'timelapse': 'hyperlapse timelapse photography, accelerated time progression, vibrant lighting shift',
    'handheld': 'authentic handheld camera, subtle organic movement, documentary realism',
    'tracking': 'smooth motorized gimbal tracking, crisp subject isolation, shallow depth of field',
    'zoom': 'slow cinematic push-in zoom, optical depth blur, rack focus',
    'static': 'locked-off studio tripod, balanced symmetry, crisp pristine detail',
    'orbit': 'continuous smooth 360 orbit rotation around subject',
    'first-person': 'immersive POV perspective, natural head-level perspective',
    'cyberpunk': 'cyberpunk neon lighting, volumetric rain reflections, futuristic holographic atmosphere',
    'vintage-film': 'vintage 16mm Kodachrome film stock, warm nostalgic tones, natural gate weave',
    'anime': 'Studio Ghibli aesthetic, vibrant hand-drawn anime keyframes, lush painterly lighting',
    '3d-render': 'Pixar/Unreal Engine 5 style 3D cinematic render, raytraced subsurface scattering'
};

export const buildEnhancedVideoPrompt = (prompt: any, style: any, negativePrompt: any, cameraMotion: any, motionStrength: any, fps?: any) => {
    let enhancedPrompt = (prompt || '').trim();

    if (style && style !== 'none' && MOTION_MAP[style]) {
        enhancedPrompt += `, ${MOTION_MAP[style]}`;
    }

    if (cameraMotion && cameraMotion !== 'none' && CAMERA_MOTION_MAP[cameraMotion]) {
        enhancedPrompt += `, camera motion: ${CAMERA_MOTION_MAP[cameraMotion]}`;
    }

    if (motionStrength !== undefined && motionStrength !== null && Number(motionStrength) !== 1) {
        const num = Number(motionStrength);
        if (num > 1.3) enhancedPrompt += ', high dynamic motion, energetic action';
        else if (num < 0.7) enhancedPrompt += ', subtle gentle motion, calm flow';
    }

    if (fps) {
        const fpsNum = Number(fps);
        if (fpsNum === 24) enhancedPrompt += ', 24fps cinematic motion, film shutter cadence';
        else if (fpsNum === 60) enhancedPrompt += ', 60fps high temporal clarity, ultra smooth motion';
    }

    if (negativePrompt && negativePrompt.trim()) {
        enhancedPrompt += `. Negative prompt: avoid ${negativePrompt.trim()}`;
    }

    return enhancedPrompt;
};

export const enhanceCinematicPrompt = (rawPrompt: any, style = 'cinematic', cameraMotion = 'none') => {
    let base = rawPrompt.trim();
    if (!base) return '';

    // Cinematography enhancer modifiers
    const enhancers = [
        'shot on 35mm anamorphic lens, f/1.8',
        'photorealistic cinematic lighting',
        'volumetric atmospheric haze',
        'masterpiece quality, 8k uhd, photorealistic textures',
        'natural color grading, shallow depth of field'
    ];

    let motionSuffix = '';
    if (cameraMotion && cameraMotion !== 'none' && CAMERA_MOTION_MAP[cameraMotion]) {
        motionSuffix = `, ${CAMERA_MOTION_MAP[cameraMotion]}`;
    }

    let styleSuffix = '';
    if (style && style !== 'none' && MOTION_MAP[style]) {
        styleSuffix = `, ${MOTION_MAP[style]}`;
    }

    return `${base}, ${enhancers.slice(0, 3).join(', ')}${styleSuffix}${motionSuffix}`;
};

export const generateVideoWithProvider = async (effectiveProvider: any, prompt: any, options: Record<string, any> = {}) => {
    let result;
    try {
        result = await callVideo(effectiveProvider, prompt, options);
    } catch (providerErr) {
        if (String(effectiveProvider).toLowerCase().includes('runway')) {
            throw providerErr;
        }
        console.log('[VideoGenerationService] Direct video call failed, falling back to chat...');
        result = await callAI(effectiveProvider, `[VIDEO GENERATION] ${prompt}`, {}, []);
    }
    return result;
};

export const extractVideoGenerationResult = (result: any) => {
    let videoUrl = null;
    let jobId = null;
    let status = 'completed';

    if (typeof result === 'string') {
        const videoMatch = result.match(/https?:\/\/[^\s]+\.(mp4|webm|mov)/i);
        if (videoMatch) videoUrl = videoMatch[0];
    } else if (result?.url) {
        videoUrl = result.url;
        jobId = result.jobId || null;
        status = result.status || 'completed';
    } else if (result?.video_url) {
        videoUrl = result.video_url;
        jobId = result.job_id || result.jobId || null;
        status = result.status || 'completed';
    } else if (result?.jobId) {
        jobId = result.jobId;
        status = result.status || 'processing';
    } else if (result?.output?.[0]) {
        videoUrl = result.output[0];
    }

    return { videoUrl, jobId, status };
};

