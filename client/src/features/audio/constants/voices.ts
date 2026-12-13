export const ELEVEN_TTS_MODELS = [
    { id: 'eleven_multilingual_v2', label: 'Multilingual v2' },
    { id: 'eleven_turbo_v2_5', label: 'Turbo v2.5' },
    { id: 'eleven_flash_v2_5', label: 'Flash v2.5' }
];

export const OPENAI_TTS_MODELS = [
    { id: 'tts-1', label: 'TTS-1 (Standard)' },
    { id: 'tts-1-hd', label: 'TTS-1 HD (High Quality)' }
];

export const OPENAI_VOICES = [
    {
        id: 'alloy',
        name: 'Alloy',
        tone: 'Versatile and balanced voice.',
        accent: 'Neutral',
        gender: 'Neutral',
        provider: 'OpenAI',
        category: 'Versatile',
        avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
        tags: ['Balanced', 'Versatile']
    },
    {
        id: 'echo',
        name: 'Echo',
        tone: 'Warm and natural, great for narration.',
        accent: 'Neutral',
        gender: 'Male',
        provider: 'OpenAI',
        category: 'Narration',
        avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
        tags: ['Warm', 'Narration']
    },
    {
        id: 'fable',
        name: 'Fable',
        tone: 'Expressive and animated, perfect for stories.',
        accent: 'British',
        gender: 'Male',
        provider: 'OpenAI',
        category: 'Storytelling',
        avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80',
        tags: ['Expressive', 'British']
    },
    {
        id: 'onyx',
        name: 'Onyx',
        tone: 'Deep and authoritative, ideal for news.',
        accent: 'US',
        gender: 'Male',
        provider: 'OpenAI',
        category: 'News',
        avatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150&auto=format&fit=crop&q=80',
        tags: ['Deep', 'Authoritative']
    },
    {
        id: 'nova',
        name: 'Nova',
        tone: 'Energetic and upbeat, good for ads.',
        accent: 'US',
        gender: 'Female',
        provider: 'OpenAI',
        category: 'Commercial',
        avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop&q=80',
        tags: ['Energetic', 'Commercial']
    },
    {
        id: 'shimmer',
        name: 'Shimmer',
        tone: 'Clear and bright, great for presentations.',
        accent: 'US',
        gender: 'Female',
        provider: 'OpenAI',
        category: 'Presentation',
        avatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=150&auto=format&fit=crop&q=80',
        tags: ['Clear', 'Bright']
    }
];

export const ELEVEN_VOICES = [
    {
        id: 'rachel',
        name: 'Rachel',
        tone: 'Warm narration and storytelling.',
        accent: 'US',
        gender: 'Female',
        provider: 'ElevenLabs',
        category: 'Narration',
        avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=150&auto=format&fit=crop&q=80',
        tags: ['Warm', 'Narration']
    },
    {
        id: 'adam',
        name: 'Adam',
        tone: 'Deep promo and bold narration.',
        accent: 'US',
        gender: 'Male',
        provider: 'ElevenLabs',
        category: 'Promo',
        avatar: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=150&auto=format&fit=crop&q=80',
        tags: ['Deep', 'Bold']
    },
    {
        id: 'bella',
        name: 'Bella',
        tone: 'Soft creator and conversational.',
        accent: 'US',
        gender: 'Female',
        provider: 'ElevenLabs',
        category: 'Conversational',
        avatar: 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=150&auto=format&fit=crop&q=80',
        tags: ['Soft', 'Creator']
    },
    {
        id: 'antoni',
        name: 'Antoni',
        tone: 'Clear explainer and instructional.',
        accent: 'US',
        gender: 'Male',
        provider: 'ElevenLabs',
        category: 'Explainer',
        avatar: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=150&auto=format&fit=crop&q=80',
        tags: ['Clear', 'Instructional']
    },
    {
        id: 'elli',
        name: 'Elli',
        tone: 'Bright, youthful story voice.',
        accent: 'US',
        gender: 'Female',
        provider: 'ElevenLabs',
        category: 'Storytelling',
        avatar: 'https://images.unsplash.com/photo-1531746020798-e6953c6e8e04?w=150&auto=format&fit=crop&q=80',
        tags: ['Bright', 'Youthful']
    }
];

export const AUDIO_OUTPUT_FORMATS = [
    { id: 'mp3_44100_128', label: 'MP3 standard' },
    { id: 'mp3_44100_192', label: 'MP3 high' },
    { id: 'pcm_44100', label: 'WAV/PCM' }
];
