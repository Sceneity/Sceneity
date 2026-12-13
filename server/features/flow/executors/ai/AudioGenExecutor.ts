import BaseExecutor from '../base/BaseExecutor.js';
import generationService from '../../../generation/service.js';
import { interpolateVariables } from '../../services/dagEngine.js';

export class AudioGenExecutor extends BaseExecutor {
    constructor() {
        super('audio.generate', 'Audio / Voice Generation (TTS)', 'ai', 5);
    }

    estimateCost() {
        return 5;
    }

    async execute({ config = {}, inputs = {}, user = {}, variables = {} }: Record<string, any>) {
        const text = interpolateVariables(inputs.text || inputs.prompt || config.text || config.prompt || '', variables);
        if (!text) throw new Error('audio.generate requires input text');

        const res = await generationService.executeGeneration({
            user,
            skipBilling: Boolean(user?.skipBilling),
            modality: 'voice',
            task: 'tts',
            prompt: text,
            model: config.model || null,
            params: { voice: config.voice || 'Adam' }
        });

        return {
            audio: res.asset?.url || res.url || res.audioUrl,
            assetId: res.asset?.id || res.assetId || null,
            text
        };
    }
}

export default new AudioGenExecutor();
