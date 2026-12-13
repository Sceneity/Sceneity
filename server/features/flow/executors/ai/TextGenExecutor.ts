import BaseExecutor from '../base/BaseExecutor.js';
import generationService from '../../../generation/service.js';
import { interpolateVariables } from '../../services/dagEngine.js';

export class TextGenExecutor extends BaseExecutor {
    constructor() {
        super('text.generate', 'Text Generation (LLM)', 'ai', 2);
    }

    estimateCost() {
        return 2;
    }

    async execute({ config = {}, inputs = {}, user = {}, variables = {} }: Record<string, any>) {
        const systemPrompt = interpolateVariables(config.systemPrompt || '', variables);
        const userPrompt = interpolateVariables(inputs.prompt || inputs.text || config.prompt || config.text || '', variables);
        const fullPrompt = systemPrompt ? `${systemPrompt}\n\n${userPrompt}` : userPrompt;

        const res = await generationService.executeGeneration({
            user,
            skipBilling: Boolean(user?.skipBilling),
            modality: 'chat',
            task: 'chat',
            prompt: fullPrompt,
            model: config.model || null,
            params: { temperature: config.temperature !== undefined ? Number(config.temperature) : 0.7 }
        });

        const textOutput = res.text || res.content || res.result || (res.asset?.url ? res.asset.url : '');
        return {
            text: textOutput,
            prompt: textOutput,
            model: res.model || config.model,
            assetId: res.asset?.id || res.assetId || null
        };
    }
}

export default new TextGenExecutor();
