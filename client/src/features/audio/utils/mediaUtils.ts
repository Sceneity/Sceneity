import { API_BASE } from '../../../utils/api';

export function resolveAudioUrl(url?: string | null): string {
    if (!url) return '';
    if (/^(?:data:|blob:)/i.test(url)) return url;

    const base = API_BASE.replace(/\/api\/?$/, '');

    // If url contains /uploads/ or localhost/10.0.2.2
    const uploadsIndex = url.indexOf('/uploads/');
    if (uploadsIndex !== -1) {
        return `${base}${url.slice(uploadsIndex)}`;
    }

    if (/^(?:https?:)?\/\/(?:10\.0\.2\.2|localhost|127\.0\.0\.1)(?::\d+)?/i.test(url)) {
        const cleanPath = url.replace(/^(?:https?:)?\/\/(?:10\.0\.2\.2|localhost|127\.0\.0\.1)(?::\d+)?/i, '');
        return `${base}${cleanPath.startsWith('/') ? '' : '/'}${cleanPath}`;
    }

    if (/^https?:\/\//i.test(url)) return url;
    if (url.startsWith('//')) return `${window.location.protocol}${url}`;
    return url.startsWith('/') ? `${base}${url}` : `${base}/${url}`;
}

export const resolveMediaUrl = resolveAudioUrl;
