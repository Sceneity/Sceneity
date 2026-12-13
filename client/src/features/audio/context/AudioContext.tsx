import { useMemo, useState, type ReactNode } from 'react';
import { ALL_AUDIO_TABS } from '../constants/tabs';
import { useAudioEnhance } from '../hooks/useAudioEnhance';
import { useAudioHistory } from '../hooks/useAudioHistory';
import { useMusicGeneration } from '../hooks/useMusicGeneration';
import { useSoundGeneration } from '../hooks/useSoundGeneration';
import { useVoiceGeneration } from '../hooks/useVoiceGeneration';
import type { AudioItem, AudioTabId, PlaybackRequest } from '../types';
import { isMusicItem, isSoundEffectItem, isVoiceoverItem } from '../utils/audioHelpers';
import { AudioContext } from './useAudioContext';

const LIBRARY_COPY: Partial<Record<AudioTabId, { title: string; empty: string }>> = {
    music: { title: 'My library', empty: 'No songs yet.' },
    voiceover: { title: 'Speech library', empty: 'No speech yet.' },
    soundfx: { title: '', empty: 'No sound effects yet.' },
    enhance: { title: 'Enhance queue', empty: 'Generate audio first, then enhance it here.' }
};

export function AudioProvider({ children }: { children: ReactNode }) {
    const [activeTab, setActiveTab] = useState<AudioTabId>('music');
    const [playbackRequest, setPlaybackRequest] = useState<PlaybackRequest | null>(null);
    const history = useAudioHistory();
    const music = useMusicGeneration({ addGeneratedItem: history.addGeneratedItem });
    const voice = useVoiceGeneration({ addGeneratedItem: history.addGeneratedItem });
    const sound = useSoundGeneration({
        addGeneratedItem: history.addGeneratedItem,
        selectItem: history.setSelected
    });

    const visibleHistory = useMemo(() => history.history.filter((item) => {
        if (activeTab === 'music') return isMusicItem(item);
        if (activeTab === 'voiceover') return isVoiceoverItem(item);
        if (activeTab === 'soundfx') return isSoundEffectItem(item);
        if (activeTab === 'enhance') return Boolean(item.audio_url);
        return true;
    }), [activeTab, history.history]);

    const selectedItem = visibleHistory.find((item) => item.id === history.selected?.id) || visibleHistory[0] || null;
    const playableItems = visibleHistory.filter((item) => item.audio_url);
    const requestPlayback = (item: AudioItem | null) => {
        if (!item?.audio_url) return;
        history.setSelected(item);
        setPlaybackRequest({ id: item.id, requestedAt: Date.now() });
    };
    const enhance = useAudioEnhance({
        target: selectedItem,
        addGeneratedItem: history.addGeneratedItem,
        onComplete: (result) => setActiveTab(result.genre === 'Enhanced Sound Effect' ? 'soundfx' : 'voiceover')
    });

    const activeTabConfig = ALL_AUDIO_TABS.find((tab) => tab.id === activeTab) || ALL_AUDIO_TABS[0]!;
    const libraryCopy = LIBRARY_COPY[activeTab] || { title: 'Audio library', empty: 'No audio yet.' };

    return (
        <AudioContext.Provider value={{
            activeTab,
            setActiveTab,
            activeTabConfig,
            music,
            voice,
            sound,
            enhance,
            history,
            visibleHistory,
            selectedItem,
            playableItems,
            playbackRequest,
            requestPlayback,
            clearPlaybackRequest: () => setPlaybackRequest(null),
            libraryTitle: libraryCopy.title,
            emptyLibraryText: libraryCopy.empty
        }}>
            {children}
        </AudioContext.Provider>
    );
}
