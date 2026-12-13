import BaseExecutor from '../base/BaseExecutor.js';

export class VideoInputExecutor extends BaseExecutor {
    constructor() {
        super('video.input', 'Video Input', 'input', 0);
    }

    async execute({ config = {}, inputs = {} }: Record<string, any>) {
        const url = config.url || config.videoUrl || inputs.video || inputs.url || null;
        return {
            video: url,
            assetId: config.assetId || null,
            duration: Number(config.duration) || null
        };
    }
}

export default new VideoInputExecutor();
