import { API_BASE } from '../../../utils/api';

const apiOrigin = () => {
    try {
        return new URL(API_BASE, window.location.origin).origin;
    } catch {
        return window.location.origin;
    }
};

/**
 * Extract a clean image URL from various formats.
 * Handles: plain strings, JSON-wrapped strings, objects with url/image_url/image/src keys.
 */
export const extractImageUrl = (value: unknown): string => {
    if (!value) return '';

    if (typeof value === 'string') {
        const trimmed = value.trim();
        // Handle JSON-wrapped URLs (e.g. '{"url":"..."}' or '["..."]')
        if ((trimmed.startsWith('{') && trimmed.endsWith('}')) || (trimmed.startsWith('[') && trimmed.endsWith(']'))) {
            try {
                return extractImageUrl(JSON.parse(trimmed));
            } catch {
                return trimmed;
            }
        }
        return trimmed;
    }

    if (Array.isArray(value)) {
        return extractImageUrl(value[0]);
    }

    // Object with common image URL keys
    const obj = value as Record<string, unknown>;
    const data = (obj.data && typeof obj.data === 'object' ? obj.data : undefined) as Record<string, unknown> | undefined;
    const output = Array.isArray(obj.output) ? obj.output : undefined;
    const images = Array.isArray(obj.images) ? (obj.images as Array<Record<string, unknown>>) : undefined;

    return extractImageUrl(
        obj.url || obj.image_url || obj.image || obj.src ||
        obj.generatedImage || obj.imageUrl || obj.result ||
        data?.image || data?.image_url || data?.url ||
        output?.[0] || images?.[0]?.url || images?.[0]?.image_url || ''
    );
};

export const normalizeImageUrl = (value: unknown): string => {
    const raw = extractImageUrl(value);

    if (!raw) return '';
    if (raw.startsWith('data:') || raw.startsWith('blob:')) return raw;

    // Handle any /uploads/ occurrence with 10.0.2.2, localhost, or 127.0.0.1 (with or without protocol)
    const uploadsIndex = raw.indexOf('/uploads/');
    if (uploadsIndex !== -1) {
        const uploadPath = raw.slice(uploadsIndex);
        return `${apiOrigin()}${uploadPath}`;
    }

    if (raw.startsWith('uploads/')) {
        return `${apiOrigin()}/${raw}`;
    }

    // Rewrite 10.0.2.2 or localhost hostnames without /uploads/
    if (/^(https?:\/\/)?(10\.0\.2\.2|localhost|127\.0\.0\.1)(:\d+)?/i.test(raw)) {
        const cleanPath = raw.replace(/^(https?:\/\/)?(10\.0\.2\.2|localhost|127\.0\.0\.1)(:\d+)?/i, '');
        return `${apiOrigin()}${cleanPath.startsWith('/') ? '' : '/'}${cleanPath}`;
    }

    if (/^https?:\/\//i.test(raw)) return raw;
    if (raw.startsWith('//')) return `${window.location.protocol}${raw}`;
    if (raw.startsWith('/')) return `${apiOrigin()}${raw}`;

    return raw;
};
