import { useState, useEffect } from 'react';
import { toast } from 'react-toastify';
import { io } from 'socket.io-client';
import { getStoredUser } from '../../../services/authStorage';
import { DEFAULT_TOAST_OPTIONS } from '../../../config/toastConfig';
import type { AudioItem, UseMusicGenerationReturn } from '../types';
import { getAudioErrorMessage } from '../utils/audioHelpers';
import apiClient from '../../../services/apiClient';

// Helper to get socket server base URL (stripping trailing /api if present)
const getSocketUrl = () => {
    const apiUrl = import.meta.env.VITE_API_URL || import.meta.env.VITE_API_BASE || 'http://localhost:8000';
    return apiUrl.replace(/\/api\/?$/, '');
};

// Shared socket instance with controlled reconnection policy
const socket = io(getSocketUrl(), {
    autoConnect: false,
    reconnection: true,
    reconnectionAttempts: 5,
    reconnectionDelay: 2000,
    reconnectionDelayMax: 10000,
    withCredentials: true,
    transports: ['websocket', 'polling']
});

interface MusicJob {
    songId: string | number;
    [key: string]: unknown;
}

interface MusicGenerationStatusEvent {
    songId: string | number;
    status: string;
    finalUrl?: string;
    finalWaveUrl?: string;
    error?: string;
}

export function useMusicGeneration({ addGeneratedItem }: { addGeneratedItem: (result: Partial<AudioItem> & { id: string | number }) => AudioItem }): UseMusicGenerationReturn {
    const [prompt, setPrompt] = useState('');
    const [mode, setMode] = useState('simple');
    const [title, setTitle] = useState('');
    const [songType, setSongType] = useState('Pop song');
    const [style, setStyle] = useState('');
    const [lyrics, setLyrics] = useState('');
    const [provider, setProvider] = useState('suno');
    const [model, setModel] = useState('music_v1');
    const [genre, setGenre] = useState('Any');
    const [mood, setMood] = useState('Any');
    const [vocalStyle, setVocalStyle] = useState('Auto');
    const [tempo, setTempo] = useState('Auto');
    const [language, setLanguage] = useState('Auto');
    const [quality, setQuality] = useState('Standard');
    
    // Status tracking for new architecture
    const [loading, setLoading] = useState(false);
    const [jobStatus, setJobStatus] = useState<string | null>(null); // 'Queued', 'Generating Music', etc.
    const [currentJob, setCurrentJob] = useState<MusicJob | null>(null);

    const resetFields = () => {
        setPrompt('');
        setTitle('');
        setStyle('');
        setLyrics('');
        setJobStatus(null);
        setCurrentJob(null);
    };

    useEffect(() => {
        if (!socket.connected) {
            socket.connect();
        }

        const handleConnect = () => {
            const user = getStoredUser() as { id?: string; userId?: string } | null;
            const roomUserId = user?.id || user?.userId || 'anonymous-user';
            socket.emit('join-room', roomUserId);
        };

        const handleConnectError = (err: Error) => {
            console.warn('Socket connection error (server may be offline):', err.message || err);
        };

        socket.on('connect', handleConnect);
        socket.on('connect_error', handleConnectError);

        const handleStatus = (data: MusicGenerationStatusEvent) => {
            if (currentJob && data.songId === currentJob.songId) {
                setJobStatus(data.status);
                if (data.status === 'Completed') {
                    setLoading(false);
                    addGeneratedItem({
                        id: data.songId,
                        audio_url: data.finalUrl,
                        waveform_url: data.finalWaveUrl,
                        title: title || 'Generated Song',
                        genre: genre !== 'Any' ? genre : songType,
                        created_at: new Date().toISOString()
                    });
                    toast.success('Music generated successfully!', DEFAULT_TOAST_OPTIONS);
                    resetFields();
                } else if (data.status === 'Failed') {
                    setLoading(false);
                    toast.error(`Generation failed: ${data.error}`, DEFAULT_TOAST_OPTIONS);
                }
            }
        };

        socket.on('generation-status', handleStatus);
        return () => {
            socket.off('connect', handleConnect);
            socket.off('connect_error', handleConnectError);
            socket.off('generation-status', handleStatus);
        };
    }, [currentJob, title, genre, songType, addGeneratedItem]);

    const appendStyle = (chip: string) => {
        setStyle((previous) => previous ? `${previous}, ${chip}` : chip);
    };

    const generateMusic = async () => {
        const basePrompt = prompt.trim();
        const stylePrompt = style.trim();
        const lyricsPrompt = lyrics.trim();
        const titlePrompt = title.trim();
        const isSimpleMode = mode === 'simple';
        
        const finalPrompt = isSimpleMode ? [
            titlePrompt ? `Title: ${titlePrompt}` : '',
            `Song type: ${songType}`,
            basePrompt ? `Extra idea: ${basePrompt}` : '',
            'Automatically write suitable lyrics, structure, melody, and production.'
        ].filter(Boolean).join('\n') : [
            titlePrompt ? `Title: ${titlePrompt}` : '',
            genre !== 'Any' ? `Genre: ${genre}` : '',
            mood !== 'Any' ? `Mood: ${mood}` : '',
            tempo !== 'Auto' ? `Tempo: ${tempo}` : '',
            language !== 'Auto' ? `Language: ${language}` : '',
            vocalStyle !== 'Auto' && vocalStyle !== 'No vocal' ? `Vocal style: ${vocalStyle}` : '',
            quality !== 'Standard' ? `Quality: ${quality}` : '',
            stylePrompt ? `Style: ${stylePrompt}` : '',
            lyricsPrompt ? `Lyrics: ${lyricsPrompt}` : '',
            vocalStyle === 'No vocal' ? 'Instrumental only. Do not include vocals.' : ''
        ].filter(Boolean).join('\n');

        if (loading || (!isSimpleMode && !finalPrompt && !basePrompt)) return;
        
        setLoading(true);
        setJobStatus('Initializing...');
        
        try {
            // Call the new architecture backend endpoint
            const response = await apiClient.post('/music/generate', {
                prompt: finalPrompt || basePrompt || 'Generate a song',
                options: {
                    songType,
                    genre: isSimpleMode ? songType : (genre === 'Any' ? 'any' : genre),
                    mood,
                    tempo,
                    language,
                    vocalStyle,
                    provider,
                    modelId: model,
                    outputFormat: quality === 'High' ? 'mp3_44100_192' : 'mp3_44100_128',
                }
            });

            if (response.data.success) {
                setCurrentJob(response.data.data);
                setJobStatus('Queued');
            } else {
                setLoading(false);
                setJobStatus(null);
                toast.error('Failed to start generation.', DEFAULT_TOAST_OPTIONS);
            }
        } catch (error) {
            setLoading(false);
            setJobStatus(null);
            toast.error(getAudioErrorMessage(error, 'Music generation request failed.'), DEFAULT_TOAST_OPTIONS);
        }
    };

    return {
        prompt, setPrompt,
        mode, setMode,
        title, setTitle,
        songType, setSongType,
        style, setStyle, appendStyle,
        lyrics, setLyrics,
        provider, setProvider,
        model, setModel,
        genre, setGenre,
        mood, setMood,
        vocalStyle, setVocalStyle,
        tempo, setTempo,
        language, setLanguage,
        quality, setQuality,
        loading,
        jobStatus,
        generateMusic
    };
}
