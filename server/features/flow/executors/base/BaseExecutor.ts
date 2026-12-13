/**
 * Sceneity Creative OS — Base Executor
 * Foundation for all modular node executors in the execution runtime.
 */

export class BaseExecutor {
  type: any;
  label: any;
  category: any;
  defaultCost: any;
    constructor(type: any, label: any, category: any, defaultCost = 0) {
        this.type = type;
        this.label = label;
        this.category = category;
        this.defaultCost = defaultCost;
    }

    /**
     * Estimates credit cost before execution
     */
    estimateCost({ config = {}, inputs = {} }: Record<string, any> = {}) {
        return this.defaultCost;
    }

    /**
     * Validates required inputs and configurations
     */
    validateInputs(inputs: Record<string, any> = {}, config: Record<string, any> = {}) {
        return { valid: true };
    }

    /**
     * Core execution method to be overridden by subclasses
     */
    async execute(_context: Record<string, any> = {}): Promise<any> {
        throw new Error(`execute() not implemented for executor type: ${this.type}`);
    }

    /**
     * Executes with automatic retry and exponential backoff for transient errors
     */
    async executeWithRetry(context: any, { maxRetries = 2, baseDelayMs = 800 }: Record<string, any> = {}) {
        let lastError = null;
        for (let attempt = 0; attempt <= maxRetries; attempt++) {
            try {
                if (attempt > 0) {
                    const delay = baseDelayMs * Math.pow(2, attempt - 1);
                    console.log(`[${this.type}] Retry attempt ${attempt}/${maxRetries} after ${delay}ms delay`);
                    await new Promise(r => setTimeout(r, delay));
                }
                return await this.execute(context);
            } catch (err: any) {
                lastError = err;
                const status = err.status || err.statusCode || (err.response?.status);
                const isTransient = status === 429 || status === 502 || status === 503 || status === 504 ||
                                    err.code === 'ECONNRESET' || err.code === 'ETIMEDOUT' ||
                                    err.message?.includes('timeout') || err.message?.includes('rate limit');

                if (!isTransient || attempt === maxRetries) {
                    throw err;
                }
            }
        }
        throw lastError;
    }

    /**
     * Converts to backward-compatible registry format
     */
    toRegistryEntry() {
        return {
            category: this.category,
            label: this.label,
            estimateCost: this.estimateCost.bind(this),
            execute: this.executeWithRetry.bind(this)
        };
    }
}

export default BaseExecutor;
