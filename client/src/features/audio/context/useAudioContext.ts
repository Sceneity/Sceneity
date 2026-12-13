import { createContext, useContext } from 'react';
import type { AudioContextValue } from '../types';

export const AudioContext = createContext<AudioContextValue | null>(null);

export function useAudioContext(): AudioContextValue {
    const context = useContext(AudioContext);
    if (!context) throw new Error('useAudioContext must be used inside AudioProvider');
    return context;
}
