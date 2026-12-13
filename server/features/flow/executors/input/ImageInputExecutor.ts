import BaseExecutor from '../base/BaseExecutor.js';

export class ImageInputExecutor extends BaseExecutor {
    constructor() {
        super('image.input', 'Image Input', 'input', 0);
    }

    async execute({ config = {}, inputs = {} }: Record<string, any>) {
        const url = config.url || config.imageUrl || inputs.image || inputs.url || null;
        return {
            image: url,
            assetId: config.assetId || null
        };
    }
}

export default new ImageInputExecutor();
