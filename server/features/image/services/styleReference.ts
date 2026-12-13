import { URL } from 'url';

const ALLOWED_REFERENCE_SOURCES = new Set(['upload', 'preset', 'recent', 'gallery']);

const cleanText = (value: any, maxLength = 120) => String(value || '').trim().slice(0, maxLength);

/**
 * SSRF and Security Validator for Reference Image URLs
 */
export const isSafeReferenceUrl = (urlString: any) => {
    if (!urlString || typeof urlString !== 'string') return false;

    // Allow relative local uploads
    if (urlString.startsWith('/uploads/') || urlString.startsWith('uploads/')) {
        return true;
    }

    try {
        const parsed = new URL(urlString);
        const protocol = parsed.protocol.toLowerCase();
        if (protocol !== 'http:' && protocol !== 'https:') {
            return false;
        }

        const hostname = parsed.hostname.toLowerCase();

        // Disallow loopbacks and local names
        if (
            hostname === 'localhost' ||
            hostname.endsWith('.localhost') ||
            hostname === '0.0.0.0' ||
            hostname === '127.0.0.1' ||
            hostname === '::1' ||
            hostname === '169.254.169.254' // Cloud instance metadata IP
        ) {
            return false;
        }

        // Disallow private IPv4 ranges
        const ipv4Match = hostname.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
        if (ipv4Match) {
            const [, o1 = 0, o2 = 0] = ipv4Match.map(Number);
            if (o1 === 10) return false; // 10.0.0.0/8
            if (o1 === 127) return false; // 127.0.0.0/8
            if (o1 === 169 && o2 === 254) return false; // 169.254.0.0/16
            if (o1 === 172 && o2 >= 16 && o2 <= 31) return false; // 172.16.0.0/12
            if (o1 === 192 && o2 === 168) return false; // 192.168.0.0/16
        }

        return true;
    } catch {
        return false;
    }
};

const getReferenceUrl = (reference: any) => {
    if (typeof reference === 'string') return reference.trim();
    if (!reference || typeof reference !== 'object') return '';
    return cleanText(reference.url || reference.image || reference.image_url || reference.thumbnail, 4096);
};

/**
 * Normalize the style reference accepted by the image generator.
 * Supports both modern { type, presetId, url, strength } and legacy references array.
 */
export const normalizeStyleReference = (referenceImage: any, references: any[] = []) => {
    const legacyReferences = Array.isArray(references) ? references : [];
    const candidate = referenceImage
        || legacyReferences.find((ref) => String(ref?.type || '').toLowerCase() === 'style' || String(ref?.type || '').toLowerCase() === 'preset' || String(ref?.type || '').toLowerCase() === 'upload')
        || legacyReferences[0]
        || null;

    const url = getReferenceUrl(candidate);
    if (!url) return null;

    if (!isSafeReferenceUrl(url)) {
        console.warn(`[StyleReference] Rejected potentially unsafe reference URL: ${url}`);
        return null;
    }

    const rawType = cleanText(candidate?.type, 32).toLowerCase();
    const rawSource = cleanText(candidate?.source, 32).toLowerCase();
    const effectiveSource = ALLOWED_REFERENCE_SOURCES.has(rawSource)
        ? rawSource
        : (ALLOWED_REFERENCE_SOURCES.has(rawType) ? rawType : (candidate?.presetId ? 'preset' : 'upload'));

    const rawStrength = Number(candidate?.strength ?? candidate?.promptStrength);
    const numericStrength = Number.isFinite(rawStrength)
        ? Math.max(0.1, Math.min(1.0, rawStrength > 1 ? rawStrength / 100 : rawStrength))
        : 0.75;

    return {
        type: 'style',
        source: effectiveSource,
        presetId: candidate?.presetId ? cleanText(candidate.presetId, 64) : null,
        url,
        thumbnail: candidate?.thumbnail ? cleanText(candidate.thumbnail, 4096) : url,
        name: cleanText(candidate?.name, 120) || 'Style reference',
        strength: Number(numericStrength.toFixed(2))
    };
};

export const STYLE_REFERENCE_PROMPT_INSTRUCTION =
    '\n\nUse the supplied style reference only as visual guidance. Match its artistic medium, color treatment, texture, lighting, and mood while creating the new subject described in the prompt. Do not copy text, logos, or exact composition from the reference.';
