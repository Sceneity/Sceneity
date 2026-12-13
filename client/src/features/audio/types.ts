import type { AxiosResponse } from 'axios';
import type { ChangeEvent, ComponentType, Dispatch, MouseEvent, SetStateAction, SyntheticEvent } from 'react';

export type AudioTabId = 'music' | 'voiceover' | 'soundfx' | 'enhance' | 'dialogue' | 'dubbing' | 'studio';

export interface AudioTabConfig {
    id: AudioTabId;
    label: string;
    icon: ComponentType<{ size?: number; className?: string }>;
}

export interface AudioItem {
    id: string | number;
    title?: string;
    genre?: string;
    lyrics?: string;
    duration?: number;
    prompt?: string;
    provider?: string;
    audio_url?: string;
    cover_url?: string;
    waveform_url?: string;
    audio_type?: string;
    voice_id?: string;
    settings?: Record<string, unknown>;
    metadata?: Record<string, unknown>;
    parent_id?: string | number | null;
    created_at?: string;
    favorited_at?: string;
    download_count?: number;
    last_downloaded_at?: string;
}

export interface VoiceItem {
    id: string;
    name: string;
    tone: string;
    provider: string;
    gender: string;
    category: string;
    avatar: string | null;
    tags: string[];
    preview_url?: string;
    description?: string;
    labels?: {
        description?: string;
        gender?: string;
        accent?: string;
    };
}

export interface FreesoundResult {
    id: string | number;
    name: string;
    username?: string;
    duration?: number;
    license?: string;
    previewUrl?: string;
    sourceUrl?: string;
    tags?: string[];
}

export interface SoundPreviewState {
    id: string | number | null;
    currentTime: number;
    duration: number;
    playing: boolean;
}

export interface PlaybackRequest {
    id: string | number;
    requestedAt: number;
}

export interface FXState {
    eqGains: number[];
    preset: string;
    bypass: boolean;
    reverbEnabled: boolean;
    reverbWet: number;
    reverbDecay: number;
    reverbPreDelay: number;
    widenerEnabled: boolean;
    stereoWidth: number;
    spatialEnabled: boolean;
    spatialPan: number;
    masterGain: number;
}

export interface AudioFXGraph {
    eqFilters: BiquadFilterNode[];
    pannerNode: StereoPannerNode | null;
    dryGain: GainNode;
    wetGain: GainNode;
    masterGainNode: GainNode;
    outputNode: GainNode;
}

export interface UseAudioHistoryReturn {
    history: AudioItem[];
    isLoading: boolean;
    selected: AudioItem | null;
    setSelected: Dispatch<SetStateAction<AudioItem | null>>;
    downloadingId: string | number | null;
    fetchHistory: () => Promise<void>;
    addGeneratedItem: (result: Partial<AudioItem> & { id: string | number }) => AudioItem;
    download: (item: AudioItem | null, event?: MouseEvent) => Promise<void>;
    remove: (id: string | number) => Promise<void>;
}

export interface UseMusicGenerationReturn {
    prompt: string;
    setPrompt: Dispatch<SetStateAction<string>>;
    mode: string;
    setMode: Dispatch<SetStateAction<string>>;
    title: string;
    setTitle: Dispatch<SetStateAction<string>>;
    songType: string;
    setSongType: Dispatch<SetStateAction<string>>;
    style: string;
    setStyle: Dispatch<SetStateAction<string>>;
    appendStyle: (chip: string) => void;
    lyrics: string;
    setLyrics: Dispatch<SetStateAction<string>>;
    provider: string;
    setProvider: Dispatch<SetStateAction<string>>;
    model: string;
    setModel: Dispatch<SetStateAction<string>>;
    genre: string;
    setGenre: Dispatch<SetStateAction<string>>;
    mood: string;
    setMood: Dispatch<SetStateAction<string>>;
    vocalStyle: string;
    setVocalStyle: Dispatch<SetStateAction<string>>;
    tempo: string;
    setTempo: Dispatch<SetStateAction<string>>;
    language: string;
    setLanguage: Dispatch<SetStateAction<string>>;
    quality: string;
    setQuality: Dispatch<SetStateAction<string>>;
    loading: boolean;
    jobStatus: string | null;
    generateMusic: () => Promise<void>;
}

export interface UseVoiceGenerationReturn {
    mode: string;
    setMode: Dispatch<SetStateAction<string>>;
    sourceFile: File | null;
    setSourceFile: Dispatch<SetStateAction<File | null>>;
    emotion: string;
    setEmotion: Dispatch<SetStateAction<string>>;
    provider: string;
    setProvider: (nextProvider: string) => void;
    title: string;
    setTitle: Dispatch<SetStateAction<string>>;
    text: string;
    setText: Dispatch<SetStateAction<string>>;
    voice: string;
    setVoice: Dispatch<SetStateAction<string>>;
    stability: number;
    setStability: Dispatch<SetStateAction<number>>;
    similarity: number;
    setSimilarity: Dispatch<SetStateAction<number>>;
    model: string;
    setModel: Dispatch<SetStateAction<string>>;
    style: number;
    setStyle: Dispatch<SetStateAction<number>>;
    speakerBoost: boolean;
    setSpeakerBoost: Dispatch<SetStateAction<boolean>>;
    outputFormat: string;
    setOutputFormat: Dispatch<SetStateAction<string>>;
    selectorOpen: boolean;
    setSelectorOpen: Dispatch<SetStateAction<boolean>>;
    voices: VoiceItem[];
    selectedVoice: VoiceItem | null;
    isLoadingVoices: boolean;
    loading: boolean;
    applyPreset: (preset: { text: string }) => void;
    generateVoice: () => Promise<void>;
}

export interface UseSoundGenerationReturn {
    title: string;
    setTitle: Dispatch<SetStateAction<string>>;
    text: string;
    setText: Dispatch<SetStateAction<string>>;
    mode: string;
    setMode: Dispatch<SetStateAction<string>>;
    duration: number;
    setDuration: Dispatch<SetStateAction<number>>;
    loop: boolean;
    setLoop: Dispatch<SetStateAction<boolean>>;
    influence: number;
    setInfluence: Dispatch<SetStateAction<number>>;
    category: string;
    setCategory: Dispatch<SetStateAction<string>>;
    loading: boolean;
    applyPreset: (prompt: string) => void;
    generateSound: () => Promise<void>;
    query: string;
    setQuery: Dispatch<SetStateAction<string>>;
    results: FreesoundResult[];
    isSearching: boolean;
    nextPage: number | null;
    importingId: string | number | null;
    preview: SoundPreviewState;
    searchFreesound: (page?: number) => Promise<void>;
    togglePreview: (event: MouseEvent<HTMLElement>, sound: FreesoundResult) => void;
    updatePreviewTime: (event: SyntheticEvent<HTMLAudioElement>, sound: FreesoundResult) => void;
    endPreview: (sound: FreesoundResult) => void;
    seekPreview: (sound: FreesoundResult, nextTime: number) => void;
    startPreviewSeeking: () => void;
    cancelPreviewSeeking: () => void;
    commitPreviewSeek: (event: ChangeEvent<HTMLInputElement> | SyntheticEvent<HTMLInputElement>) => void;
    importFreesound: (sound: FreesoundResult) => Promise<void>;
}

export interface UseAudioEnhanceReturn {
    title: string;
    setTitle: Dispatch<SetStateAction<string>>;
    preset: string;
    setPreset: Dispatch<SetStateAction<string>>;
    loading: boolean;
    enhanceAudio: () => Promise<void>;
}

export interface AudioContextValue {
    activeTab: AudioTabId;
    setActiveTab: Dispatch<SetStateAction<AudioTabId>>;
    activeTabConfig: AudioTabConfig;
    music: UseMusicGenerationReturn;
    voice: UseVoiceGenerationReturn;
    sound: UseSoundGenerationReturn;
    enhance: UseAudioEnhanceReturn;
    history: UseAudioHistoryReturn;
    visibleHistory: AudioItem[];
    selectedItem: AudioItem | null;
    playableItems: AudioItem[];
    playbackRequest: PlaybackRequest | null;
    requestPlayback: (item: AudioItem | null) => void;
    clearPlaybackRequest: () => void;
    libraryTitle: string;
    emptyLibraryText: string;
}

export type AudioDownloadResponse = AxiosResponse<Blob>;
