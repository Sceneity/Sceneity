import BaseExecutor from '../base/BaseExecutor.js';

export class RouterExecutor extends BaseExecutor {
    constructor() {
        super('logic.router', 'Value Router', 'logic', 0);
    }

    async execute({ config = {}, inputs = {} }: Record<string, any>) {
        const inputVal = inputs.input ?? inputs.value ?? config.defaultRoute ?? 'route_1';
        const route = String(inputVal).toLowerCase();

        return {
            selectedRoute: route,
            output: inputs.input ?? inputs.value,
            out1: route === 'route_1' ? inputs.input : null,
            out2: route === 'route_2' ? inputs.input : null,
            out3: route === 'route_3' ? inputs.input : null
        };
    }
}

export default new RouterExecutor();
