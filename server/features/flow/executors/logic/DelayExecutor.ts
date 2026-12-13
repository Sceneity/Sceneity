import BaseExecutor from '../base/BaseExecutor.js';

export class DelayExecutor extends BaseExecutor {
    constructor() {
        super('logic.delay', 'Execution Delay', 'logic', 0);
    }

    async execute({ config = {}, inputs = {} }: Record<string, any>) {
        const seconds = Math.min(60, Math.max(1, Number(config.seconds) || 2));
        await new Promise(resolve => setTimeout(resolve, seconds * 1000));

        return {
            passed: true,
            output: inputs.input ?? inputs.value ?? true,
            delaySeconds: seconds
        };
    }
}

export default new DelayExecutor();
