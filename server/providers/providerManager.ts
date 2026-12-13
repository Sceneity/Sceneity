import mockProvider from './mockProvider.js';
// import falProvider from './fal.provider.js';
// import replicateProvider from './replicate.provider.js';

class ProviderManager {
  providers: any;
  fallbackChains: any;
    constructor() {
        this.providers = {
            mock: mockProvider,
            // fal: falProvider,
            // replicate: replicateProvider
        };
        // Fallback chain definition
        this.fallbackChains = {
            music: ['mock'], // e.g., ['replicate', 'fal', 'mock']
            lyrics: ['mock'], // e.g., ['openai', 'mock']
            vocals: ['mock'] // e.g., ['elevenlabs', 'mock']
        };
    }

    getProvider(providerName: any) {
        if (!this.providers[providerName]) {
            throw new Error(`Provider ${providerName} not found`);
        }
        return this.providers[providerName];
    }

    async generateWithFallback(type: any, fnName: any, ...args: any[]) {
        const chain = this.fallbackChains[type];
        if (!chain || chain.length === 0) {
            throw new Error(`No fallback chain defined for type: ${type}`);
        }

        let lastError = null;
        for (const providerName of chain) {
            try {
                console.log(`[ProviderManager] Attempting ${fnName} with provider: ${providerName}`);
                const provider = this.getProvider(providerName);
                if (typeof provider[fnName] !== 'function') {
                    throw new Error(`Method ${fnName} not implemented in ${providerName}`);
                }
                const result = await provider[fnName](...args);
                return { provider: providerName, result };
            } catch (error: any) {
                console.warn(`[ProviderManager] Provider ${providerName} failed:`, error.message);
                lastError = error;
                // Move to next provider in the chain
            }
        }

        throw new Error(`All providers in chain ${type} failed. Last error: ${lastError?.message}`);
    }

    async generateMusic(prompt: any, options: any) {
        return this.generateWithFallback('music', 'generateMusic', prompt, options);
    }

    async generateLyrics(prompt: any, options: any) {
        return this.generateWithFallback('lyrics', 'generateLyrics', prompt, options);
    }

    async generateVocals(lyrics: any, options: any) {
        return this.generateWithFallback('vocals', 'generateVocals', lyrics, options);
    }
}

export default new ProviderManager();
