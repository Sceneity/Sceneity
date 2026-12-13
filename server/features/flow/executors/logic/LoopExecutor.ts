import BaseExecutor from '../base/BaseExecutor.js';

export class LoopExecutor extends BaseExecutor {
    constructor() {
        super('logic.loop', 'Loop Iterator', 'logic', 0);
    }

    async execute({ config = {}, inputs = {} }: Record<string, any>) {
        const items = Array.isArray(inputs.items) ? inputs.items : (inputs.array ? inputs.array : [inputs.item].filter(Boolean));
        const iterations = Math.min(Number(config.maxIterations) || 10, items.length);

        return {
            items: items.slice(0, iterations),
            count: items.slice(0, iterations).length,
            completed: true
        };
    }
}

export default new LoopExecutor();
