import { Mic2, Music2, SlidersHorizontal, Volume2, Users, Globe, Disc3 } from 'lucide-react';
import type { AudioTabConfig } from '../types';

export const AUDIO_TABS: AudioTabConfig[] = [
    { id: 'music', label: 'Music', icon: Music2 },
    { id: 'voiceover', label: 'Voice & Clone', icon: Mic2 },
    { id: 'soundfx', label: 'Sound FX', icon: Volume2 }
];

export const AUDIO_MORE_TABS: AudioTabConfig[] = [
    { id: 'enhance', label: 'Enhance & 8D', icon: SlidersHorizontal },
    { id: 'dialogue', label: 'Dialogue Studio', icon: Users },
    { id: 'dubbing', label: 'Dubbing', icon: Globe },
    { id: 'studio', label: 'Audio Studio', icon: Disc3 }
];

export const ALL_AUDIO_TABS: AudioTabConfig[] = [...AUDIO_TABS, ...AUDIO_MORE_TABS];
