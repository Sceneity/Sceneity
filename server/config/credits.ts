/**
 * Task-based Credit Pricing and Margin System - Sceneity / Intellstudio
 * 
 * Credits are calculated based on task requirements (type, quality, duration, resolution)
 * and internal margins, rather than raw provider costs.
 */

export const CREDIT_RULES: Record<string, any> = {
    image: {
        standard: 5,
        high: 15,
        ultra: 30,
        edit: 10,
        inpaint: 10,
        outpaint: 15,
        removeBg: 8,
        replaceBg: 12,
        removeObject: 10,
        replaceObject: 12,
        relight: 12,
        restyle: 12,
        variation: 8
    },

    upscale: {
        '2x': 10,
        '4x': 25,
        '8x': 50
    },

    video: {
        '5s': 30,
        '10s': 60,
        '15s': 100,
        '30s': 200
    },

    voice: {
        base: 5,
        per1000Chars: 2,
        voiceClone: 50
    },

    music: {
        standard: 30,
        premium: 60
    },

    soundEffects: {
        standard: 5,
        hd: 10
    },

    chat: {
        simple: 1,
        long: 2,
        reasoning: 5,
        coding: 8
    },

    videoEditor: {
        captions: 10,
        talkingHead: 40,
        scriptToVideo: 15,
        directorEdit: 10,
        videoToSfx: 12
    },

    flow: {
        text: 2,
        image: 15,
        video: 25,
        audio: 5,
        music: 40,
        threeD: 35,
        process: 1,
        logic: 0
    },

    storyboard: {
        scriptBreakdown: 15,
        shotGenerate: 15
    }
};

export const RESOLUTION_MULTIPLIERS = {
    '480p': 1.0,
    '720p': 1.2,
    '1080p': 1.5,
    '2k': 2.0,
    '4k': 3.0,
    'standard': 1.0,
    'hd': 1.5,
    'ultra': 2.0
};

export const DURATION_MULTIPLIERS = {
    3: 0.8,
    5: 1.0,
    8: 1.6,
    10: 2.0,
    15: 3.0,
    20: 4.0,
    30: 6.0
};

/**
 * Calculate credits required for an AI generation task
 */
export function calculateTaskCredits(taskType: any, options: Record<string, any> = {}) {
    switch (taskType) {
        case 'image':
        case 'text-to-image': {
            const quality = (options.quality || 'standard').toLowerCase();
            let base = CREDIT_RULES.image[quality] || CREDIT_RULES.image.standard;
            const res = (options.resolution || '').toLowerCase();
            const resMult = (RESOLUTION_MULTIPLIERS as Record<string, number>)[res] || 1.0;
            return Math.round(base * resMult);
        }

        case 'image-edit':
        case 'inpaint':
        case 'outpaint':
        case 'remove-background':
        case 'removeBg':
        case 'replace-background':
        case 'replaceBg':
        case 'upscale': {
            if (taskType === 'upscale' || options.action === 'upscale') {
                const scale = options.scale || '2x';
                return CREDIT_RULES.upscale[scale] || CREDIT_RULES.upscale['2x'];
            }
            const action = options.action || taskType;
            if (action === 'inpaint') return CREDIT_RULES.image.inpaint;
            if (action === 'outpaint') return CREDIT_RULES.image.outpaint;
            if (action === 'remove-background' || action === 'removeBg') return CREDIT_RULES.image.removeBg;
            if (action === 'replace-background' || action === 'replaceBg') return CREDIT_RULES.image.replaceBg;
            if (action === 'relight') return CREDIT_RULES.image.relight;
            if (action === 'restyle') return CREDIT_RULES.image.restyle;
            return CREDIT_RULES.image.edit;
        }

        case 'video':
        case 'text-to-video':
        case 'image-to-video': {
            const duration = Number(options.duration || 5);
            let base = CREDIT_RULES.video['5s'];
            if (duration >= 30) base = CREDIT_RULES.video['30s'];
            else if (duration >= 15) base = CREDIT_RULES.video['15s'];
            else if (duration >= 10) base = CREDIT_RULES.video['10s'];
            else base = CREDIT_RULES.video['5s'];

            const res = (options.resolution || '720p').toLowerCase();
            const resMult = (RESOLUTION_MULTIPLIERS as Record<string, number>)[res] || 1.0;
            return Math.round(base * resMult);
        }

        case 'voice':
        case 'text-to-speech': {
            const charCount = Number(options.charCount || options.prompt?.length || 500);
            const blocks = Math.ceil(charCount / 1000);
            return Math.max(CREDIT_RULES.voice.base, blocks * CREDIT_RULES.voice.per1000Chars);
        }

        case 'music': {
            const quality = (options.quality || 'standard').toLowerCase();
            return CREDIT_RULES.music[quality] || CREDIT_RULES.music.standard;
        }

        case 'sound-effects':
        case 'sfx': {
            const quality = (options.quality || 'standard').toLowerCase();
            return CREDIT_RULES.soundEffects[quality] || CREDIT_RULES.soundEffects.standard;
        }

        case 'chat': {
            const mode = (options.mode || 'simple').toLowerCase();
            return CREDIT_RULES.chat[mode] || CREDIT_RULES.chat.simple;
        }

        case 'flow':
        case 'flow-node': {
            const nodeType = (options.nodeType || options.type || 'logic').toLowerCase();
            if (nodeType.includes('text') || nodeType.includes('llm')) return CREDIT_RULES.flow.text;
            if (nodeType.includes('image')) return CREDIT_RULES.flow.image;
            if (nodeType.includes('video')) return CREDIT_RULES.flow.video;
            if (nodeType.includes('music')) return CREDIT_RULES.flow.music;
            if (nodeType.includes('audio') || nodeType.includes('tts') || nodeType.includes('voice')) return CREDIT_RULES.flow.audio;
            if (nodeType.includes('3d') || nodeType.includes('threed')) return CREDIT_RULES.flow.threeD;
            if (nodeType.includes('resize') || nodeType.includes('filter') || nodeType.includes('crop') || nodeType.includes('process')) return CREDIT_RULES.flow.process;
            return CREDIT_RULES.flow.logic;
        }

        case 'storyboard':
        case 'script-to-video': {
            const action = options.action || 'scriptBreakdown';
            return CREDIT_RULES.storyboard[action] || CREDIT_RULES.storyboard.scriptBreakdown;
        }

        default:
            return 5;
    }
}

export default {
    CREDIT_RULES,
    RESOLUTION_MULTIPLIERS,
    DURATION_MULTIPLIERS,
    calculateTaskCredits
};
