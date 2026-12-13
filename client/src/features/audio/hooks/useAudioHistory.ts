import { useCallback, useEffect, useState, type MouseEvent } from 'react';
import { toast } from 'react-toastify';
import { DEFAULT_TOAST_OPTIONS } from '../../../config/toastConfig';
import { audioService } from '../../../services/audioService';
import type { AudioItem, UseAudioHistoryReturn } from '../types';
import { getAudioErrorMessage, getDownloadFileName, normalizeAudioItem } from '../utils/audioHelpers';

export function useAudioHistory(): UseAudioHistoryReturn {
    const [history, setHistory] = useState<AudioItem[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [selected, setSelected] = useState<AudioItem | null>(null);
    const [downloadingId, setDownloadingId] = useState<string | number | null>(null);

    const fetchHistory = useCallback(async () => {
        try {
            setIsLoading(true);
            const data = await audioService.getHistory();
            const items = data.items || [];
            setHistory(items);
            setSelected((previous) => previous || items[0] || null);
        } catch (error) {
            console.error('Failed to fetch audio history:', error);
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchHistory();
    }, [fetchHistory]);

    const addGeneratedItem = useCallback((result: Partial<AudioItem> & { id: string | number }): AudioItem => {
        const item = normalizeAudioItem(result);
        setHistory((previous) => [item, ...previous]);
        setSelected(item);
        return item;
    }, []);

    const download = useCallback(async (item: AudioItem | null, event?: MouseEvent) => {
        event?.stopPropagation();
        if (!item?.id || !item?.audio_url || downloadingId === item.id) return;
        setDownloadingId(item.id);
        try {
            const response = await audioService.download(String(item.id));
            const blobUrl = window.URL.createObjectURL(response.data);
            const link = document.createElement('a');
            link.href = blobUrl;
            link.download = getDownloadFileName(item, response);
            document.body.appendChild(link);
            link.click();
            link.remove();
            window.URL.revokeObjectURL(blobUrl);
            setHistory((previous) => previous.map((audio) => audio.id === item.id ? {
                ...audio,
                download_count: Number(audio.download_count || 0) + 1,
                last_downloaded_at: new Date().toISOString()
            } : audio));
            toast.success('Download started', DEFAULT_TOAST_OPTIONS);
        } catch (error) {
            console.error('Failed to download audio item:', error);
            toast.error(getAudioErrorMessage(error, 'Failed to download audio.'), DEFAULT_TOAST_OPTIONS);
        } finally {
            setDownloadingId(null);
        }
    }, [downloadingId]);

    const remove = useCallback(async (id: string | number) => {
        try {
            await audioService.delete(String(id));
            setHistory((previous) => previous.filter((item) => item.id !== id));
            setSelected((previous) => previous?.id === id ? null : previous);
            toast.success('Audio deleted', DEFAULT_TOAST_OPTIONS);
        } catch (error) {
            console.error('Failed to delete audio item:', error);
            toast.error(getAudioErrorMessage(error, 'Failed to delete audio.'), DEFAULT_TOAST_OPTIONS);
        }
    }, []);

    return {
        history,
        isLoading,
        selected,
        setSelected,
        downloadingId,
        fetchHistory,
        addGeneratedItem,
        download,
        remove
    };
}
