import { useState } from 'react';
import { toast } from 'react-toastify';
import { DEFAULT_TOAST_OPTIONS } from '../../../config/toastConfig';
import { audioService } from '../../../services/audioService';
import type { AudioItem, UseAudioEnhanceReturn } from '../types';
import { getAudioErrorMessage } from '../utils/audioHelpers';

interface UseAudioEnhanceParams {
    target: AudioItem | null;
    addGeneratedItem: (result: Partial<AudioItem> & { id: string | number }) => AudioItem;
    onComplete?: (result: Partial<AudioItem> & { genre?: string }) => void;
}

export function useAudioEnhance({ target, addGeneratedItem, onComplete }: UseAudioEnhanceParams): UseAudioEnhanceReturn {
    const [title, setTitle] = useState('');
    const [preset, setPreset] = useState('voice_clean');
    const [loading, setLoading] = useState(false);

    const enhanceAudio = async () => {
        if (!target?.audio_url || loading) return;
        setLoading(true);
        try {
            const result = await audioService.enhance({
                id: String(target.id),
                audioUrl: target.audio_url,
                preset
            });
            if (result.success) {
                addGeneratedItem({
                    ...result,
                    title: title.trim() || result.title || `Enhanced: ${target.title || 'Audio'}`
                });
                setTitle('');
                onComplete?.(result);
                toast.success('Audio enhanced successfully', DEFAULT_TOAST_OPTIONS);
            }
        } catch (error) {
            toast.error(getAudioErrorMessage(error, 'Audio enhancement failed.'), DEFAULT_TOAST_OPTIONS);
        } finally {
            setLoading(false);
        }
    };

    return { title, setTitle, preset, setPreset, loading, enhanceAudio };
}
