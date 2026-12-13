import BaseExecutor from '../base/BaseExecutor.js';
import generationService from '../../../generation/service.js';
import { calculateTaskCredits } from '../../../../config/credits.js';
import { interpolateVariables } from '../../services/dagEngine.js';

export class VideoGenExecutor extends BaseExecutor {
    constructor() {
        super('video.generate', 'Video Generation', 'ai', 30);
    }

    estimateCost({ config = {} }: Record<string, any> = {}) {
        return calculateTaskCredits('image-to-video', {
            duration: config.duration || 5,
            quality: config.quality || 'standard',
            model: config.model
        });
    }

    async execute({ config = {}, inputs = {}, user = {}, variables = {} }: Record<string, any>) {
        const imageUrl = inputs.image || config.imageUrl || config.url || null;
        const prompt = interpolateVariables(inputs.prompt || inputs.text || config.prompt || config.text || '', variables);
        const task = imageUrl ? 'image-to-video' : 'text-to-video';

        const res = await generationService.executeGeneration({
            user,
            skipBilling: Boolean(user?.skipBilling),
            modality: 'video',
            task,
            prompt,
            quality: config.quality || 'standard',
            model: config.model || null,
            params: {
                imageUrl,
                duration: Number(config.duration) || 5,
                cameraMotion: config.cameraMotion || 'auto',
                motionStrength: config.motionStrength ? Number(config.motionStrength) : 1.0,
                aspectRatio: config.aspectRatio || '16:9'
            }
        });

        return {
            video: res.asset?.url || res.url || res.videoUrl,
            assetId: res.asset?.id || res.assetId || null,
            duration: config.duration || 5,
            model: res.model || config.model
        };
    }
}

export default new VideoGenExecutor();
