import BaseExecutor from '../base/BaseExecutor.js';

export class FfmpegTransformExecutor extends BaseExecutor {
    constructor() {
        super('ffmpeg.transform', 'FFmpeg Transform', 'processing', 0);
    }

    async execute({ config = {}, inputs = {} }: Record<string, any>) {
        const video = inputs.video || config.videoUrl || null;
        const audio = inputs.audio || config.audioUrl || null;
        const filterGraph = config.filterGraph || 'scale=1920:1080';

        return {
            video: video || audio,
            filterGraph,
            transformed: true
        };
    }
}

export default new FfmpegTransformExecutor();
