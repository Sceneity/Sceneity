import { useRef, useState, type ChangeEvent, type Dispatch, type MouseEvent, type SetStateAction, type SyntheticEvent } from 'react';
import { toast } from 'react-toastify';
import { DEFAULT_TOAST_OPTIONS } from '../../../config/toastConfig';
import { audioService } from '../../../services/audioService';
import type { AudioItem, FreesoundResult, SoundPreviewState, UseSoundGenerationReturn } from '../types';
import { getAudioErrorMessage } from '../utils/audioHelpers';

interface UseSoundGenerationParams {
    addGeneratedItem: (result: Partial<AudioItem> & { id: string | number }) => AudioItem;
    selectItem: Dispatch<SetStateAction<AudioItem | null>>;
}

export function useSoundGeneration({ addGeneratedItem, selectItem }: UseSoundGenerationParams): UseSoundGenerationReturn {
    const seekingRef = useRef(false);
    const [title, setTitle] = useState('');
    const [text, setText] = useState('');
    const [mode, setMode] = useState('ai');
    const [duration, setDuration] = useState(5);
    const [loop, setLoop] = useState(false);
    const [influence, setInfluence] = useState(0.3);
    const [category, setCategory] = useState('Cinematic');
    const [loading, setLoading] = useState(false);
    const [query, setQuery] = useState('');
    const [results, setResults] = useState<FreesoundResult[]>([]);
    const [isSearching, setIsSearching] = useState(false);
    const [nextPage, setNextPage] = useState<number | null>(null);
    const [importingId, setImportingId] = useState<string | number | null>(null);
    const [preview, setPreview] = useState<SoundPreviewState>({ id: null, currentTime: 0, duration: 0, playing: false });

    const applyPreset = (prompt: string) => {
        setText((previous) => previous ? `${previous}, ${prompt}` : prompt);
    };

    const generateSound = async () => {
        if (!text.trim() || loading) return;
        setLoading(true);
        try {
            const result = await audioService.generateSoundEffect({
                text: text.trim(),
                durationSeconds: duration,
                loop,
                promptInfluence: influence,
                modelId: 'eleven_text_to_sound_v2',
                category,
                outputFormat: 'mp3_44100_128'
            });
            if (result.success) {
                addGeneratedItem({
                    ...result,
                    title: title.trim() || result.title || 'AI Sound Effect'
                });
                setTitle('');
                setText('');
                toast.success('Sound effect generated successfully', DEFAULT_TOAST_OPTIONS);
            }
        } catch (error) {
            toast.error(getAudioErrorMessage(error, 'Sound effect generation failed.'), DEFAULT_TOAST_OPTIONS);
        } finally {
            setLoading(false);
        }
    };

    const searchFreesound = async (page = 1) => {
        const searchQuery = query.trim();
        if (!searchQuery || isSearching) return;
        setIsSearching(true);
        try {
            const data = await audioService.searchFreesound({ query: searchQuery, page });
            const nextResults = data.results || [];
            setResults((previous) => page > 1 ? [...previous, ...nextResults] : nextResults);
            setNextPage(data.next || null);
            toast.success(nextResults.length ? 'Sound search completed' : 'No sounds found', DEFAULT_TOAST_OPTIONS);
        } catch (error) {
            toast.error(getAudioErrorMessage(error, 'Freesound search failed.'), DEFAULT_TOAST_OPTIONS);
        } finally {
            setIsSearching(false);
        }
    };

    const togglePreview = (event: MouseEvent<HTMLElement>, sound: FreesoundResult) => {
        const currentAudio = event.currentTarget.closest('.audio-sfx-result')?.querySelector('audio');
        if (!currentAudio) return;
        document.querySelectorAll<HTMLAudioElement>('.audio-sfx-result-card audio').forEach((audio) => {
            if (audio !== currentAudio) {
                audio.pause();
                audio.currentTime = 0;
            }
        });
        if (!currentAudio.paused) {
            currentAudio.pause();
            setPreview((previous) => ({ ...previous, id: sound.id, playing: false }));
            return;
        }
        currentAudio.play()
            .then(() => setPreview({
                id: sound.id,
                currentTime: currentAudio.currentTime || 0,
                duration: currentAudio.duration || Number(sound.duration) || 0,
                playing: true
            }))
            .catch(() => setPreview((previous) => ({ ...previous, id: sound.id, playing: false })));
    };

    const updatePreviewTime = (event: SyntheticEvent<HTMLAudioElement>, sound: FreesoundResult) => {
        if (seekingRef.current && event.type === 'timeupdate') return;
        const audio = event.currentTarget;
        setPreview((previous) => previous.id === sound.id ? {
            id: sound.id,
            currentTime: audio.currentTime || 0,
            duration: audio.duration || Number(sound.duration) || previous.duration || 0,
            playing: !audio.paused
        } : previous);
    };

    const endPreview = (sound: FreesoundResult) => {
        setPreview((previous) => previous.id === sound.id ? {
            id: sound.id,
            currentTime: 0,
            duration: previous.duration || Number(sound.duration) || 0,
            playing: false
        } : previous);
    };

    const importFreesound = async (sound: FreesoundResult) => {
        if (!sound?.previewUrl || importingId) return;
        setImportingId(sound.id);
        try {
            const result = await audioService.importFreesound({
                previewUrl: sound.previewUrl,
                name: sound.name,
                freesoundId: sound.id,
                username: sound.username,
                license: sound.license,
                sourceUrl: sound.sourceUrl,
                duration: sound.duration,
                tags: sound.tags || []
            });
            if (result.success) {
                addGeneratedItem(result);
                selectItem({ id: result.id });
                toast.success('Sound imported successfully', DEFAULT_TOAST_OPTIONS);
            }
        } catch (error) {
            toast.error(getAudioErrorMessage(error, 'Freesound import failed.'), DEFAULT_TOAST_OPTIONS);
        } finally {
            setImportingId(null);
        }
    };

    const seekPreview = (sound: FreesoundResult, nextTime: number) => {
        setPreview((previous) => previous.id === sound.id ? { ...previous, currentTime: nextTime } : previous);
    };

    const startPreviewSeeking = () => {
        seekingRef.current = true;
    };

    const cancelPreviewSeeking = () => {
        seekingRef.current = false;
    };

    const commitPreviewSeek = (event: ChangeEvent<HTMLInputElement> | SyntheticEvent<HTMLInputElement>) => {
        const target = event.currentTarget;
        const audio = target.closest('.audio-sfx-control')?.querySelector('audio');
        if (audio) audio.currentTime = Number(target.value);
        seekingRef.current = false;
    };

    return {
        title, setTitle,
        text, setText,
        mode, setMode,
        duration, setDuration,
        loop, setLoop,
        influence, setInfluence,
        category, setCategory,
        loading,
        applyPreset,
        generateSound,
        query, setQuery,
        results,
        isSearching,
        nextPage,
        importingId,
        preview,
        searchFreesound,
        togglePreview,
        updatePreviewTime,
        endPreview,
        seekPreview,
        startPreviewSeeking,
        cancelPreviewSeeking,
        commitPreviewSeek,
        importFreesound
    };
}
