import { normalizeImageUrl } from './imageUrl';
import { getStoredUser } from '../../../services/authStorage';
import logoUrl from '../../../assets/logo.png';
import { API_BASE } from '../../../utils/api';

/**
 * Apply logo watermark to image blob using HTML5 Canvas for free tier users.
 * Guaranteed to never hang or throw; safely resolves with original blob on any error.
 */
const applyClientWatermark = async (blob: Blob): Promise<Blob> => {
    return new Promise((resolve) => {
        const timeoutId = setTimeout(() => {
            resolve(blob);
        }, 2500);

        try {
            const url = window.URL.createObjectURL(blob);
            const img = new Image();

            img.onload = () => {
                try {
                    const canvas = document.createElement('canvas');
                    canvas.width = img.naturalWidth || img.width || 1024;
                    canvas.height = img.naturalHeight || img.height || 1024;
                    const ctx = canvas.getContext('2d');
                    if (!ctx) {
                        clearTimeout(timeoutId);
                        window.URL.revokeObjectURL(url);
                        return resolve(blob);
                    }

                    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

                    const logo = new Image();
                    logo.onload = () => {
                        try {
                            const logoW = Math.max(80, Math.min(240, Math.round(canvas.width * 0.16)));
                            const logoH = Math.round(logo.naturalHeight * (logoW / (logo.naturalWidth || 1))) || Math.round(logoW * 0.35);
                            const margin = Math.max(16, Math.round(Math.min(canvas.width, canvas.height) * 0.035));
                            const x = Math.max(0, canvas.width - logoW - margin);
                            const y = Math.max(0, canvas.height - logoH - margin);

                            ctx.drawImage(logo, x, y, logoW, logoH);
                            canvas.toBlob((watermarkedBlob) => {
                                clearTimeout(timeoutId);
                                window.URL.revokeObjectURL(url);
                                resolve(watermarkedBlob || blob);
                            }, blob.type || 'image/png');
                        } catch {
                            clearTimeout(timeoutId);
                            window.URL.revokeObjectURL(url);
                            resolve(blob);
                        }
                    };

                    logo.onerror = () => {
                        clearTimeout(timeoutId);
                        window.URL.revokeObjectURL(url);
                        resolve(blob);
                    };

                    logo.src = logoUrl || '/logo.png';
                } catch {
                    clearTimeout(timeoutId);
                    window.URL.revokeObjectURL(url);
                    resolve(blob);
                }
            };

            img.onerror = () => {
                clearTimeout(timeoutId);
                window.URL.revokeObjectURL(url);
                resolve(blob);
            };

            img.src = url;
        } catch {
            clearTimeout(timeoutId);
            resolve(blob);
        }
    });
};

/**
 * Triggers a native file download in the browser.
 */
const triggerBlobDownload = (blob: Blob, filename: string): void => {
    const objectUrl = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.style.display = 'none';
    link.href = objectUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();

    setTimeout(() => {
        try {
            document.body.removeChild(link);
            window.URL.revokeObjectURL(objectUrl);
        } catch {
            // Ignore removal errors
        }
    }, 1500);
};

/**
 * Download an image cleanly and reliably across desktop and mobile.
 * Handles CORS bypass, local storage, external CDNs, blob conversion, and watermarking.
 */
export const downloadImage = async (imageUrl: string, customFilename?: string): Promise<void> => {
    const normalizedUrl = normalizeImageUrl(imageUrl);
    if (!normalizedUrl) return;

    // Detect format/extension
    let ext = 'png';
    try {
        const cleanPath = (normalizedUrl.split('?')[0] ?? '').split('#')[0] ?? '';
        const match = cleanPath.match(/\.([a-zA-Z0-9]+)$/);
        if (match && match[1]) {
            const rawExt = match[1].toLowerCase();
            if (['png', 'jpg', 'jpeg', 'webp', 'gif', 'svg'].includes(rawExt)) {
                ext = rawExt === 'jpeg' ? 'jpg' : rawExt;
            }
        }
    } catch {
        ext = 'png';
    }

    const filename = customFilename || `sceneity-${Date.now()}.${ext}`;

    const user = getStoredUser();
    const userPlan = String(user?.plan || user?.tier || user?.subscription || 'free').toLowerCase();
    const isFree = !user || (userPlan === 'free' && user?.role !== 'admin');

    let blob: Blob | null = null;

    // 1. Data or Blob URL: direct client fetch
    if (normalizedUrl.startsWith('data:') || normalizedUrl.startsWith('blob:')) {
        try {
            const resp = await fetch(normalizedUrl);
            if (resp.ok) blob = await resp.blob();
        } catch (err) {
            console.warn('[Download] Failed to fetch data/blob URL:', err);
        }
    }

    // 2. Direct fetch with CORS support
    if (!blob) {
        try {
            const resp = await fetch(normalizedUrl, { mode: 'cors' });
            if (resp.ok) {
                const fetchedBlob = await resp.blob();
                if (fetchedBlob && fetchedBlob.size > 0) {
                    blob = fetchedBlob;
                }
            }
        } catch {
            // CORS or network error — fallback to server proxy
        }
    }

    // 3. Fallback to Server Proxy (bypasses CORS restrictions)
    if (!blob) {
        try {
            const proxyEndpoint = `${API_BASE}/upload/proxy-download?url=${encodeURIComponent(normalizedUrl)}&filename=${encodeURIComponent(filename)}`;
            const resp = await fetch(proxyEndpoint);
            if (resp.ok) {
                const fetchedBlob = await resp.blob();
                if (fetchedBlob && fetchedBlob.size > 0) {
                    blob = fetchedBlob;
                }
            }
        } catch (err) {
            console.warn('[Download] Proxy fetch failed:', err);
        }
    }

    // 4. If we successfully have a blob, apply optional watermark and trigger download
    if (blob) {
        if (isFree && blob.type && blob.type.startsWith('image/') && !blob.type.includes('svg')) {
            try {
                blob = await applyClientWatermark(blob);
            } catch {
                // If watermarking failed, proceed with original blob
            }
        }

        triggerBlobDownload(blob, filename);
        return;
    }

    // 5. Ultimate fallback: Direct browser attachment via server proxy endpoint or window.open
    try {
        const proxyUrl = `${API_BASE}/upload/proxy-download?url=${encodeURIComponent(normalizedUrl)}&filename=${encodeURIComponent(filename)}`;
        const fallbackLink = document.createElement('a');
        fallbackLink.style.display = 'none';
        fallbackLink.href = proxyUrl;
        fallbackLink.download = filename;
        fallbackLink.target = '_self';
        document.body.appendChild(fallbackLink);
        fallbackLink.click();

        setTimeout(() => {
            try {
                document.body.removeChild(fallbackLink);
            } catch {
                // Ignore
            }
        }, 1500);
    } catch {
        window.open(normalizedUrl, '_blank');
    }
};
