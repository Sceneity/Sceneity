import { useEffect, useRef, useState, type ChangeEvent, type SyntheticEvent } from 'react';
import type { AudioItem, PlaybackRequest } from '../types';

interface UseAudioPlayerParams {
    selectedItem: AudioItem | null;
    playableItems: AudioItem[];
    playbackRequest: PlaybackRequest | null;
    requestPlayback: (item: AudioItem | null) => void;
    clearPlaybackRequest: () => void;
}

export function useAudioPlayer({ selectedItem, playableItems, playbackRequest, requestPlayback, clearPlaybackRequest }: UseAudioPlayerParams) {
    const playerRef = useRef<HTMLAudioElement | null>(null);
    const seekingRef = useRef(false);
    const [isPlaying, setIsPlaying] = useState(false);
    const [currentTime, setCurrentTime] = useState(0);
    const [duration, setDuration] = useState(0);
    const selectedIndex = playableItems.findIndex((item) => item.id === selectedItem?.id);

    useEffect(() => {
        if (!playbackRequest || selectedItem?.id !== playbackRequest.id || !selectedItem?.audio_url) return;
        const player = playerRef.current;
        if (!player) return;
        player.play()
            .then(() => setIsPlaying(true))
            .catch(() => setIsPlaying(false))
            .finally(clearPlaybackRequest);
    }, [clearPlaybackRequest, playbackRequest, selectedItem]);

    const playAtIndex = (index: number) => {
        if (!playableItems.length) return;
        const nextIndex = (index + playableItems.length) % playableItems.length;
        const nextItem = playableItems[nextIndex];
        if (nextItem) requestPlayback(nextItem);
    };

    const toggle = () => {
        const player = playerRef.current;
        if (!player || !selectedItem?.audio_url) return;
        if (player.paused) {
            player.play()
                .then(() => setIsPlaying(true))
                .catch(() => setIsPlaying(false));
            return;
        }
        player.pause();
        setIsPlaying(false);
    };

    const handleLoadedMetadata = (event: SyntheticEvent<HTMLAudioElement>) => {
        setDuration(event.currentTarget.duration || 0);
        setCurrentTime(event.currentTarget.currentTime || 0);
    };

    const handleTimeUpdate = (event: SyntheticEvent<HTMLAudioElement>) => {
        if (!seekingRef.current) setCurrentTime(event.currentTarget.currentTime || 0);
    };

    const handleSeek = (event: ChangeEvent<HTMLInputElement>) => setCurrentTime(Number(event.target.value));
    const startSeeking = () => { seekingRef.current = true; };
    const cancelSeeking = () => { seekingRef.current = false; };

    const commitSeek = (event: ChangeEvent<HTMLInputElement> | SyntheticEvent<HTMLInputElement>) => {
        if (playerRef.current) playerRef.current.currentTime = Number(event.currentTarget.value);
        seekingRef.current = false;
    };

    const handleEnded = () => {
        if (playableItems.length > 1) playAtIndex(selectedIndex + 1);
        else setIsPlaying(false);
    };

    return {
        playerRef,
        isPlaying,
        setIsPlaying,
        currentTime,
        setCurrentTime,
        duration,
        selectedIndex,
        playAtIndex,
        toggle,
        handleLoadedMetadata,
        handleTimeUpdate,
        handleSeek,
        startSeeking,
        cancelSeeking,
        commitSeek,
        handleEnded
    };
}
