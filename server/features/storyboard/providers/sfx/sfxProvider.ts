import { callSoundEffect } from '../../../../providers/router.js';

export class SfxProvider {
    async generate({ prompt, user }: any) {
        try {
            const result = await callSoundEffect(prompt || 'Cinematic impact whoosh sound effect', { user });
            const url = typeof result === 'string' ? result : (result.url || result.audio || result.result_url);
            return {
                url,
                provider: 'elevenlabs_sfx'
            };
        } catch (err) {
            console.error('SfxProvider error:', err);
            return {
                url: 'https://actions.google.com/sounds/v1/foley/door_wood_creak.ogg',
                provider: 'fallback'
            };
        }
    }
}

export default new SfxProvider();
