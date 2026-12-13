/**
 * Sceneity Creative OS — Flow Studio Master Executor Registry
 * Modular, provider-independent execution runtime.
 */

// Input
import TextInputExecutor from './input/TextInputExecutor.js';
import ImageInputExecutor from './input/ImageInputExecutor.js';
import VideoInputExecutor from './input/VideoInputExecutor.js';
import AudioInputExecutor from './input/AudioInputExecutor.js';
import FileInputExecutor from './input/FileInputExecutor.js';

// AI Generation
import TextGenExecutor from './ai/TextGenExecutor.js';
import ImageGenExecutor from './ai/ImageGenExecutor.js';
import VideoGenExecutor from './ai/VideoGenExecutor.js';
import AudioGenExecutor from './ai/AudioGenExecutor.js';
import MusicGenExecutor from './ai/MusicGenExecutor.js';
import ThreeDGenExecutor from './ai/ThreeDGenExecutor.js';

// Processing
import ImageResizeExecutor from './processing/ImageResizeExecutor.js';
import ImageUpscaleExecutor from './processing/ImageUpscaleExecutor.js';
import BackgroundRemoveExecutor from './processing/BackgroundRemoveExecutor.js';
import VideoTrimExecutor from './processing/VideoTrimExecutor.js';
import VideoUpscaleExecutor from './processing/VideoUpscaleExecutor.js';
import AudioDspExecutor from './processing/AudioDspExecutor.js';
import FfmpegTransformExecutor from './processing/FfmpegTransformExecutor.js';

// Logic
import ConditionExecutor from './logic/ConditionExecutor.js';
import RouterExecutor from './logic/RouterExecutor.js';
import LoopExecutor from './logic/LoopExecutor.js';
import MergeExecutor from './logic/MergeExecutor.js';
import DelayExecutor from './logic/DelayExecutor.js';

// Output
import SaveAssetExecutor from './output/SaveAssetExecutor.js';
import ExportExecutor from './output/ExportExecutor.js';
import DownloadExecutor from './output/DownloadExecutor.js';
import SendToProjectExecutor from './output/SendToProjectExecutor.js';

/**
 * Registry of modular executor instances
 */
export const EXECUTORS = {
    // 1. Input
    'text.input': TextInputExecutor,
    'prompt_input': TextInputExecutor,
    'image.input': ImageInputExecutor,
    'image_input': ImageInputExecutor,
    'video.input': VideoInputExecutor,
    'video_input': VideoInputExecutor,
    'audio.input': AudioInputExecutor,
    'audio_input': AudioInputExecutor,
    'file.input': FileInputExecutor,

    // 2. AI Generation
    'text.generate': TextGenExecutor,
    'llm_generate': TextGenExecutor,
    'image.generate': ImageGenExecutor,
    'text_to_image': ImageGenExecutor,
    'video.generate': VideoGenExecutor,
    'image_to_video': VideoGenExecutor,
    'audio.generate': AudioGenExecutor,
    'audio_tts': AudioGenExecutor,
    'music.generate': MusicGenExecutor,
    'music_generate': MusicGenExecutor,
    'threed.generate': ThreeDGenExecutor,

    // 3. Processing
    'image.resize': ImageResizeExecutor,
    'image.upscale': ImageUpscaleExecutor,
    'background.remove': BackgroundRemoveExecutor,
    'video.trim': VideoTrimExecutor,
    'video.upscale': VideoUpscaleExecutor,
    'audio.dsp': AudioDspExecutor,
    'ffmpeg.transform': FfmpegTransformExecutor,

    // 4. Logic
    'logic.condition': ConditionExecutor,
    'logic.router': RouterExecutor,
    'logic.loop': LoopExecutor,
    'logic.merge': MergeExecutor,
    'logic.delay': DelayExecutor,

    // 5. Output
    'output.save_asset': SaveAssetExecutor,
    'output.export': ExportExecutor,
    'output.download': DownloadExecutor,
    'output.send_to_project': SendToProjectExecutor,
    'composition': SendToProjectExecutor
};

/**
 * Backward-compatible dictionary matching the previous NODE_REGISTRY interface
 */
export const NODE_REGISTRY = Object.entries(EXECUTORS).reduce((acc: Record<string, any>, [type, executor]) => {
    acc[type] = executor.toRegistryEntry();
    return acc;
}, {} as Record<string, any>);

/**
 * Gets an executor by node type, with intelligent fallback for specialized sub-nodes
 */
export const getExecutor = (type: any) => {
    const execMap = EXECUTORS as Record<string, any>;
    if (execMap[type]) return execMap[type];

    // Intelligent category-based fallbacks for story, agent, creative, processing, and input/output nodes
    if (type.startsWith('story.') || type.startsWith('agent.') || type.includes('text') || type.includes('script') || type.includes('prompt')) {
        return EXECUTORS['text.generate'] || EXECUTORS['llm_generate'];
    }
    if (type.startsWith('creative.')) {
        return EXECUTORS['text.input'];
    }
    if (type.includes('image') || type.includes('poster') || type.includes('concept') || type.includes('background') || type.includes('character') || type.includes('product')) {
        return EXECUTORS['image.generate'];
    }
    if (type.includes('video') || type.includes('motion') || type.includes('camera') || type.includes('lip_sync') || type.includes('scene')) {
        return EXECUTORS['video.generate'];
    }
    if (type.includes('audio') || type.includes('voice') || type.includes('sound') || type.includes('dialogue') || type.includes('ambient') || type.includes('music')) {
        return EXECUTORS['audio.generate'];
    }
    if (type.startsWith('processing.') || type.startsWith('logic.')) {
        return EXECUTORS['ffmpeg.transform'] || EXECUTORS['logic.router'];
    }
    if (type.startsWith('output.')) {
        return EXECUTORS['output.export'] || EXECUTORS['output.send_to_project'];
    }

    return null;
};

/**
 * Calculates estimated credits for a node
 */
export const estimateNodeCost = (type: any, config: Record<string, any> = {}, inputs: Record<string, any> = {}) => {
    const executor = getExecutor(type);
    if (!executor) return 0;
    return executor.estimateCost({ config, inputs });
};

export default EXECUTORS;
