import BaseExecutor from '../base/BaseExecutor.js';
import generationService from '../../../generation/service.js';
import { calculateTaskCredits } from '../../../../config/credits.js';
import { interpolateVariables } from '../../services/dagEngine.js';

export class ImageGenExecutor extends BaseExecutor {
    constructor() {
        super('image.generate', 'Image Generation', 'ai', 10);
    }

    estimateCost({ config = {} }: Record<string, any> = {}) {
        return calculateTaskCredits('text-to-image', {
            quality: config.quality || 'standard',
            model: config.model
        });
    }

    async execute({ config = {}, inputs = {}, user = {}, variables = {} }: Record<string, any>) {
        const prompt = interpolateVariables(inputs.prompt || inputs.text || config.prompt || config.text || '', variables);
        const negativePrompt = interpolateVariables(config.negativePrompt || '', variables);

        const res = await generationService.executeGeneration({
            user,
            skipBilling: Boolean(user?.skipBilling),
            modality: 'image',
            task: 'text-to-image',
            prompt,
            quality: config.quality || 'standard',
            model: config.model || null,
            params: {
                aspectRatio: config.aspectRatio || '16:9',
                negativePrompt,
                style: config.style || null
            }
        });

        return {
            image: res.asset?.url || res.url || res.imageUrl,
            assetId: res.asset?.id || res.assetId || null,
            prompt,
            model: res.model || config.model
        };
    }
}

export default new ImageGenExecutor();
