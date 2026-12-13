import BaseExecutor from '../base/BaseExecutor.js';
import generationService from '../../../generation/service.js';
import { interpolateVariables } from '../../services/dagEngine.js';

export class ThreeDGenExecutor extends BaseExecutor {
    constructor() {
        super('threed.generate', '3D Mesh Generation', 'ai', 35);
    }

    estimateCost() {
        return 35;
    }

    async execute({ config = {}, inputs = {}, user = {}, variables = {} }: Record<string, any>) {
        const prompt = interpolateVariables(inputs.prompt || inputs.text || config.prompt || config.text || '', variables);
        const imageUrl = inputs.image || config.imageUrl || null;

        const res = await generationService.executeGeneration({
            user,
            skipBilling: Boolean(user?.skipBilling),
            modality: '3d',
            task: imageUrl ? 'image-to-3d' : 'text-to-3d',
            prompt,
            params: { imageUrl, format: config.format || 'glb' }
        });

        return {
            model3d: res.asset?.url || res.url || res.modelUrl,
            assetId: res.asset?.id || res.assetId || null,
            format: config.format || 'glb'
        };
    }
}

export default new ThreeDGenExecutor();
