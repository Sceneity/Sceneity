import { callMusic } from '../../../../providers/router.js';

export class MusicProvider {
    async generate({ prompt, mood = 'cinematic', duration = 15, user }: any) {
        try {
            const result = await callMusic(prompt || `Cinematic ${mood} background music`, { duration, user });
            const url = typeof result === 'string' ? result : (result.url || result.audio || result.result_url);
            return {
                url,
                provider: 'suno_udio',
                duration
            };
        } catch (err) {
            console.error('MusicProvider error:', err);
            return {
                url: 'https://actions.google.com/sounds/v1/ambient/rain_heavy.ogg',
                provider: 'fallback',
                duration
            };
        }
    }
}

export default new MusicProvider();
