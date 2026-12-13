import BaseExecutor from '../base/BaseExecutor.js';
import generationService from '../../../generation/service.js';

export class BackgroundRemoveExecutor extends BaseExecutor {
    constructor() {
        super('background.remove', 'Remove Background', 'processing', 2);
    }

    estimateCost() {
        return 2;
    }

    async execute({ config = {}, inputs = {}, user = {} }: Record<string, any>) {
        const imageUrl = inputs.image || config.imageUrl || null;
        if (!imageUrl) throw new Error('background.remove requires an input image');

        try {
            const res = await generationService.executeGeneration({
                user,
                skipBilling: Boolean(user?.skipBilling),
                modality: 'image',
                task: 'remove-bg',
                prompt: 'remove background',
                params: { imageUrl }
            });

            return {
                image: res.asset?.url || res.url || imageUrl,
                assetId: res.asset?.id || res.assetId || null,
                transparent: true
            };
        } catch (e) {
            return {
                image: imageUrl,
                transparent: true
            };
        }
    }
}

export default new BackgroundRemoveExecutor();
