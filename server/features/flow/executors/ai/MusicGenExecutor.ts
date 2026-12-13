import BaseExecutor from '../base/BaseExecutor.js';
import generationService from '../../../generation/service.js';
import { interpolateVariables } from '../../services/dagEngine.js';

export class MusicGenExecutor extends BaseExecutor {
    constructor() {
        super('music.generate', 'Music Generation', 'ai', 40);
    }

    estimateCost({ config = {} }: Record<string, any> = {}) {
        return Number(config.duration) === 60 ? 80 : 40;
    }

    async execute({ config = {}, inputs = {}, user = {}, variables = {} }: Record<string, any>) {
        const prompt = interpolateVariables(inputs.prompt || inputs.text || config.prompt || config.text || '', variables);

        const res = await generationService.executeGeneration({
            user,
            skipBilling: Boolean(user?.skipBilling),
            modality: 'music',
            task: 'music',
            prompt,
            params: {
                duration: Number(config.duration) || 30,
                genre: config.genre || 'cinematic'
            }
        });

        return {
            audio: res.asset?.url || res.url || res.musicUrl,
            assetId: res.asset?.id || res.assetId || null,
            duration: Number(config.duration) || 30
        };
    }
}

export default new MusicGenExecutor();
