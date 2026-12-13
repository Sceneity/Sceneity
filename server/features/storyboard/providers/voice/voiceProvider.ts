import { callVoice } from '../../../../providers/router.js';

export class VoiceProvider {
    async generate({ text, voiceId = '21m00Tcm4TlvDq8ikWAM', user }: any) {
        try {
            const result = await callVoice(text, { voiceId, user });
            const url = typeof result === 'string' ? result : (result.url || result.audio || result.result_url);
            return {
                url,
                provider: 'elevenlabs',
                voiceId
            };
        } catch (err) {
            console.error('VoiceProvider error:', err);
            return {
                url: 'https://actions.google.com/sounds/v1/speech/greeting.ogg',
                provider: 'fallback',
                voiceId
            };
        }
    }
}

export default new VoiceProvider();
