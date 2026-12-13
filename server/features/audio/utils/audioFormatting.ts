import path from 'path';

export const titleFromText = (text: any) => {
    const cleaned = String(text || '').replace(/\s+/g, ' ').trim();
    if (!cleaned) return 'Voiceover';
    return cleaned.length > 52 ? `${cleaned.slice(0, 49)}...` : cleaned;
};

export const buildMusicPrompt = (prompt: any, genre: any, instrumental: any) => {
    const parts = [String(prompt || '').trim()];
    if (genre && genre !== 'any') parts.push(`Genre: ${genre}.`);
    if (instrumental) parts.push('Instrumental only, no vocals.');
    return parts.filter(Boolean).join('\n');
};

export const formatDuration = (seconds: any) => {
    const safeSeconds = Math.max(0, Math.round(Number(seconds) || 0));
    return `${Math.floor(safeSeconds / 60)}:${String(safeSeconds % 60).padStart(2, '0')}`;
};

export const sanitizeDownloadName = (value: any) => String(value || 'audio')
    .replace(/[^a-z0-9._ -]+/gi, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80) || 'audio';

const AUDIO_MIME_EXTENSIONS = {
    'audio/mpeg': '.mp3',
    'audio/mp3': '.mp3',
    'audio/wav': '.wav',
    'audio/x-wav': '.wav',
    'audio/ogg': '.ogg',
    'audio/aac': '.aac',
    'audio/flac': '.flac',
    'audio/webm': '.webm',
};

export const extensionFromAudio = (audioUrl: any, contentType = '') => {
    const fromUrl = path.extname(new URL(audioUrl, 'http://localhost').pathname);
    if (fromUrl) return fromUrl;
    const mimeKey = (String(contentType || '').split(';')[0] || '').toLowerCase();
    return (AUDIO_MIME_EXTENSIONS as Record<string, string>)[mimeKey] || '.mp3';
};
