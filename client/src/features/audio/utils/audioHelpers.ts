import type { CSSProperties } from 'react';
import type { AudioDownloadResponse, AudioItem } from '../types';

export function getAudioErrorMessage(err: unknown, fallback: string): string {
    const errorObj = err as { response?: { data?: { details?: string; error?: string } }; message?: string } | null;
    return errorObj?.response?.data?.details || errorObj?.response?.data?.error || errorObj?.message || fallback;
}

export function getAudioKind(item?: Partial<AudioItem> | null): 'soundfx' | 'voiceover' | 'music' {
    const type = String(item?.audio_type || '').toLowerCase();
    const genre = String(item?.genre || '').toLowerCase();
    if (type.includes('sound') || genre.includes('sound effect')) return 'soundfx';
    if (type.includes('voice') || genre.includes('voiceover') || genre.includes('enhanced voice')) return 'voiceover';
    return 'music';
}

export const isVoiceoverItem = (item?: Partial<AudioItem> | null): boolean => getAudioKind(item) === 'voiceover';
export const isSoundEffectItem = (item?: Partial<AudioItem> | null): boolean => getAudioKind(item) === 'soundfx';
export const isMusicItem = (item?: Partial<AudioItem> | null): boolean => getAudioKind(item) === 'music';

export function songCoverStyle(item?: Partial<AudioItem> | null): CSSProperties {
    const source = `${item?.title || ''}${item?.prompt || ''}${item?.genre || ''}`;
    let hash = 0;
    for (let index = 0; index < source.length; index += 1) {
        hash = (hash * 31 + source.charCodeAt(index)) % 360;
    }
    return {
        '--cover-a': `hsl(${hash}, 72%, 50%)`,
        '--cover-b': `hsl(${(hash + 42) % 360}, 64%, 42%)`,
        '--cover-c': `hsl(${(hash + 156) % 360}, 68%, 58%)`
    } as CSSProperties;
}

export function normalizeAudioItem(result: Partial<AudioItem> & { id: string | number }): AudioItem {
    return {
        id: result.id,
        title: result.title,
        genre: result.genre,
        lyrics: result.lyrics,
        duration: result.duration,
        prompt: result.prompt,
        provider: result.provider,
        audio_url: result.audio_url,
        cover_url: result.cover_url,
        audio_type: result.audio_type,
        voice_id: result.voice_id,
        settings: result.settings,
        metadata: result.metadata,
        parent_id: result.parent_id,
        created_at: result.created_at
    };
}

export function getDownloadFileName(item: Partial<AudioItem> | null, response: AudioDownloadResponse): string {
    const disposition = response.headers?.['content-disposition'] || '';
    const utfMatch = disposition.match(/filename\*=UTF-8''([^;]+)/i);
    const plainMatch = disposition.match(/filename="?([^";]+)"?/i);
    if (utfMatch?.[1]) return decodeURIComponent(utfMatch[1]);
    if (plainMatch?.[1]) return plainMatch[1];
    const fallbackName = String(item?.title || item?.audio_type || 'audio')
        .replace(/[^a-z0-9._ -]+/gi, '')
        .replace(/\s+/g, '-')
        .replace(/-+/g, '-')
        .replace(/^-+|-+$/g, '') || 'audio';
    const ext = item?.audio_url?.match(/\.[a-z0-9]+(?:\?|$)/i)?.[0]?.replace('?', '') || '.mp3';
    return fallbackName.toLowerCase().endsWith(ext.toLowerCase()) ? fallbackName : `${fallbackName}${ext}`;
}
