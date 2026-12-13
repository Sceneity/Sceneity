import BaseProvider from './baseprovider.js';
import ElevenLabsProvider from './elevenlabsprovider.js';
import StabilityProvider from './stabilityprovider.js';
import FreesoundProvider from './freesoundprovider.js';
import dotenv from 'dotenv';

dotenv.config();

export default class AmbienceFoleyProvider extends BaseProvider {
  elevenLabs: any;
  stability: any;
  freesound: any;
    constructor() {
        super('Ambience & Foley Engine');
        this.elevenLabs = new ElevenLabsProvider();
        this.stability = new StabilityProvider();
        this.freesound = new FreesoundProvider();
    }

    /**
     * Generate cinematic atmospheric background soundscapes
     * @param {string} prompt Descriptive prompt (e.g., 'cyberpunk rainy alley with distant sirens')
     * @param {Object} options durationSeconds, loop, reverb, environmentPreset
     */
    async generateAmbience(prompt: any, options: Record<string, any> = {}) {
        const duration = Number(options.durationSeconds || options.duration) || 10;
        const loop = options.loop ?? true;

        console.log(`[AmbienceFoley] Synthesizing atmospheric ambience: "${prompt}" (loop: ${loop}, duration: ${duration}s)`);

        const enrichedPrompt = `cinematic ambient background atmosphere, room tone, high fidelity spatial audio, ${prompt}`;

        // 1. ElevenLabs Sound Generation
        if (this.elevenLabs.apiKey) {
            try {
                const buffer = await this.elevenLabs.generateSoundEffect(enrichedPrompt, {
                    durationSeconds: duration,
                    loop,
                    promptInfluence: 0.4
                });

                return {
                    success: true,
                    type: 'ambience',
                    provider: 'elevenlabs',
                    audioBuffer: buffer,
                    prompt: enrichedPrompt,
                    duration
                };
            } catch (err: any) {
                console.warn(`[AmbienceFoley] ElevenLabs failed (${err.message}). Trying Freesound library...`);
            }
        }

        // 2. Freesound search & download fallback
        try {
            const results = await this.freesound.searchSounds(prompt);
            if (results && results.length > 0) {
                return {
                    success: true,
                    type: 'ambience',
                    provider: 'freesound',
                    url: results[0].previewUrl || results[0].downloadUrl,
                    title: results[0].name
                };
            }
        } catch (err: any) {
            console.warn(`[AmbienceFoley] Freesound search failed (${err.message})`);
        }

        // 3. Fallback mock ambience
        return {
            success: true,
            type: 'ambience',
            provider: 'mock',
            url: 'https://cdn.freesound.org/previews/316/316844_4921277-lq.mp3',
            message: 'Simulated ambient soundscape'
        };
    }

    /**
     * Generate Foley sound effects (footsteps, cloth rustle, punch, door creak, gun cock, etc.)
     * @param {string} prompt Concrete physical interaction description
     * @param {Object} options intensity, surfaceMaterial, action
     */
    async generateFoley(prompt: any, options: Record<string, any> = {}) {
        const action = options.action || '';
        const material = options.material || '';
        const foleyPrompt = [
            action,
            material,
            prompt,
            'isolated crisp sound effect, dry studio recording, no background music'
        ].filter(Boolean).join(', ');

        console.log(`[AmbienceFoley] Generating foley SFX: "${foleyPrompt}"`);

        if (this.elevenLabs.apiKey) {
            try {
                const buffer = await this.elevenLabs.generateSoundEffect(foleyPrompt, {
                    durationSeconds: options.durationSeconds || 3,
                    loop: false,
                    promptInfluence: 0.5
                });

                return {
                    success: true,
                    type: 'foley',
                    provider: 'elevenlabs',
                    audioBuffer: buffer,
                    prompt: foleyPrompt
                };
            } catch (err: any) {
                console.warn(`[AmbienceFoley] ElevenLabs Foley failed: ${err.message}`);
            }
        }

        // Fallback to Freesound
        try {
            const results = await this.freesound.searchSounds(prompt);
            if (results && results.length > 0) {
                return {
                    success: true,
                    type: 'foley',
                    provider: 'freesound',
                    url: results[0].previewUrl || results[0].downloadUrl,
                    title: results[0].name
                };
            }
        } catch (err: any) {
            console.warn(`[AmbienceFoley] Freesound Foley search failed (${err.message})`);
        }

        return {
            success: true,
            type: 'foley',
            provider: 'mock',
            url: 'https://cdn.freesound.org/previews/566/566435_11861866-lq.mp3',
            message: 'Simulated foley sound effect'
        };
    }
}
