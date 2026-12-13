import BaseExecutor from '../base/BaseExecutor.js';

export class AudioInputExecutor extends BaseExecutor {
    constructor() {
        super('audio.input', 'Audio Input', 'input', 0);
    }

    async execute({ config = {}, inputs = {} }: Record<string, any>) {
        const url = config.url || config.audioUrl || inputs.audio || inputs.url || null;
        return {
            audio: url,
            assetId: config.assetId || null,
            duration: Number(config.duration) || null
        };
    }
}

export default new AudioInputExecutor();
