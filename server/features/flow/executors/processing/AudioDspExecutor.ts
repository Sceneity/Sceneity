import BaseExecutor from '../base/BaseExecutor.js';

export class AudioDspExecutor extends BaseExecutor {
    constructor() {
        super('audio.dsp', 'Audio DSP & Filters', 'processing', 0);
    }

    async execute({ config = {}, inputs = {} }: Record<string, any>) {
        const audioUrl = inputs.audio || config.audioUrl || null;
        if (!audioUrl) throw new Error('audio.dsp requires an input audio');

        const filter = config.filter || 'normalize';
        const gain = Number(config.gain) || 0;

        return {
            audio: audioUrl,
            filter,
            gain,
            processed: true
        };
    }
}

export default new AudioDspExecutor();
