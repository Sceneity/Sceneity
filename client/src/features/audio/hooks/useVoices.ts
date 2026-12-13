import { useEffect, useMemo, useState } from 'react';
import { audioService } from '../../../services/audioService';
import { ELEVEN_VOICES, OPENAI_VOICES } from '../constants/voices';
import type { VoiceItem } from '../types';

interface RawProviderVoice {
    id: string;
    name: string;
    description?: string;
    provider?: string;
    category?: string;
    avatar?: string | null;
    preview_url?: string;
    labels?: {
        description?: string;
        gender?: string;
        accent?: string;
    };
}

export function useVoices(provider: string): { voices: VoiceItem[]; isLoadingVoices: boolean } {
    const [providerVoices, setProviderVoices] = useState<RawProviderVoice[]>([]);
    const [isLoadingVoices, setIsLoadingVoices] = useState(false);

    useEffect(() => {
        let active = true;
        const fetchVoices = async () => {
            try {
                setIsLoadingVoices(true);
                const data = await audioService.getVoices('', 60, provider);
                if (active) setProviderVoices(data.voices || []);
            } catch {
                if (active) setProviderVoices([]);
            } finally {
                if (active) setIsLoadingVoices(false);
            }
        };
        fetchVoices();
        return () => { active = false; };
    }, [provider]);

    const voices = useMemo<VoiceItem[]>(() => {
        const defaultList: VoiceItem[] = (provider === 'openai' ? OPENAI_VOICES : ELEVEN_VOICES) as VoiceItem[];
        if (!providerVoices.length) return defaultList;
        return providerVoices.map((item) => {
            const matched = defaultList.find(d => d.id === item.id || d.name?.toLowerCase() === item.name?.toLowerCase());
            return {
                id: item.id,
                name: item.name,
                tone: item.description || item.labels?.description || matched?.tone || item.category || 'Voice',
                provider: item.provider || matched?.provider || (provider === 'openai' ? 'OpenAI' : 'ElevenLabs'),
                gender: item.labels?.gender || matched?.gender || 'Neutral',
                category: matched?.category || item.category || 'Voice',
                avatar: item.avatar || matched?.avatar || null,
                tags: matched?.tags || [item.labels?.accent || item.labels?.gender || 'Natural'],
                preview_url: item.preview_url
            };
        });
    }, [provider, providerVoices]);

    return { voices, isLoadingVoices };
}
