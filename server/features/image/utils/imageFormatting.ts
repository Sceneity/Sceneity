import fs from 'fs';
import path from 'path';

export const extractImageUrl = (value: any): string => {
    if (!value) return '';
    if (typeof value === 'string') {
        const trimmed = value.trim();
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

    return extractImageUrl(
        value.url ||
        value.image_url ||
        value.image ||
        value.src ||
        value.sample ||
        value.output?.[0] ||
        value.images?.[0]?.url ||
        value.images?.[0]?.image_url
    );
};

export const normalizeImageUrl = (req: any, value: any) => {
    const url = extractImageUrl(value);
    if (!url) return '';
    if (/^(data:|blob:|https?:\/\/)/i.test(url)) return url;
    if (url.startsWith('//')) return `${req.protocol}:${url}`;

    const origin = process.env.PUBLIC_SERVER_URL || `${req.protocol}://${req.get('host')}`;
    if (url.startsWith('/')) return `${origin}${url}`;
    if (url.startsWith('uploads/')) return `${origin}/${url}`;

    return url;
};

export const isLikelyBase64Image = (value: any) => {
    if (!value || typeof value !== 'string') return false;
    const compact = value.trim().replace(/\s/g, '');
    return compact.length > 100 && /^[A-Za-z0-9+/]+={0,2}$/.test(compact);
};
