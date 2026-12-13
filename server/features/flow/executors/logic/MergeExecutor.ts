import BaseExecutor from '../base/BaseExecutor.js';

export class MergeExecutor extends BaseExecutor {
    constructor() {
        super('logic.merge', 'Merge Barrier', 'logic', 0);
    }

    async execute({ config = {}, inputs = {} }: Record<string, any>) {
        // Collect all non-null inputs into combined array/object
        const merged: any[] = [];
        Object.keys(inputs).forEach(key => {
            if (inputs[key] !== undefined && inputs[key] !== null) {
                merged.push(inputs[key]);
            }
        });

        return {
            merged,
            primary: merged[0] || null,
            count: merged.length
        };
    }
}

export default new MergeExecutor();
