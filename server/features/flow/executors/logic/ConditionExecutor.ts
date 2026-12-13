import BaseExecutor from '../base/BaseExecutor.js';
import { interpolateVariables } from '../../services/dagEngine.js';

export class ConditionExecutor extends BaseExecutor {
    constructor() {
        super('logic.condition', 'Condition Branch', 'logic', 0);
    }

    async execute({ config = {}, inputs = {}, variables = {} }: Record<string, any>) {
        const leftRaw = inputs.value ?? inputs.text ?? config.leftOperand ?? '';
        const left = typeof leftRaw === 'string' ? interpolateVariables(leftRaw, variables) : leftRaw;
        const operator = config.operator || '==';
        const rightRaw = config.rightOperand ?? '';
        const right = typeof rightRaw === 'string' ? interpolateVariables(rightRaw, variables) : rightRaw;

        let conditionMet = false;
        switch (operator) {
            case '==':
            case 'eq':
                conditionMet = String(left) === String(right);
                break;
            case '!=':
            case 'neq':
                conditionMet = String(left) !== String(right);
                break;
            case '>':
                conditionMet = Number(left) > Number(right);
                break;
            case '>=':
                conditionMet = Number(left) >= Number(right);
                break;
            case '<':
                conditionMet = Number(left) < Number(right);
                break;
            case '<=':
                conditionMet = Number(left) <= Number(right);
                break;
            case 'contains':
                conditionMet = String(left).toLowerCase().includes(String(right).toLowerCase());
                break;
            case 'not_empty':
                conditionMet = Boolean(left && String(left).trim().length > 0);
                break;
            default:
                conditionMet = Boolean(left);
        }

        return {
            result: conditionMet,
            trueBranch: conditionMet ? (inputs.trueValue ?? inputs.value ?? true) : null,
            falseBranch: !conditionMet ? (inputs.falseValue ?? inputs.value ?? false) : null
        };
    }
}

export default new ConditionExecutor();
