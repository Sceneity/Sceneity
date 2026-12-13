import BaseExecutor from '../base/BaseExecutor.js';
import { interpolateVariables } from '../../services/dagEngine.js';

export class TextInputExecutor extends BaseExecutor {
    constructor() {
        super('text.input', 'Text Input', 'input', 0);
    }

    async execute({ config = {}, inputs = {}, variables = {} }: Record<string, any>) {
        const raw = config.text || config.prompt || inputs.text || inputs.prompt || '';
        const resolved = interpolateVariables(raw, variables);
        return {
            text: resolved,
            prompt: resolved
        };
    }
}

export default new TextInputExecutor();
