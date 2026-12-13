import axios from 'axios';
import fs from 'fs';
import path from 'path';
import { isLikelyBase64Image } from '../utils/imageFormatting.js';

export const getImageBuffer = async (imageInput: any, { maxBytes = 50 * 1024 * 1024 }: Record<string, any> = {}) => {
    const imageUrl = String(imageInput || '').trim();
    if (!imageUrl) throw new Error('Image reference is empty');

    const ensureAllowedSize = (buffer: any) => {
        if (buffer.length > maxBytes) {
            throw new Error(`Image exceeds the ${Math.round(maxBytes / 1024 / 1024)} MB limit`);
        }
        return buffer;
    };

    if (imageUrl.startsWith('data:')) {
        const match = imageUrl.match(/^data:image\/[a-zA-Z0-9.+-]+;base64,(.+)$/);
        if (!match || !match[1]) throw new Error('Unsupported image data URL');
        return ensureAllowedSize(Buffer.from(match[1], 'base64'));
    }

    if (isLikelyBase64Image(imageUrl)) {
        return ensureAllowedSize(Buffer.from(imageUrl.replace(/\s/g, ''), 'base64'));
    }

    try {
        let localPath = null;
        if (imageUrl.includes('/uploads/')) {
            const parts = imageUrl.split('/uploads/');
            const fileName = parts[parts.length - 1] || '';
            localPath = path.resolve(process.cwd(), 'uploads', fileName);
        } else if (imageUrl.startsWith('uploads/')) {
            localPath = path.resolve(process.cwd(), imageUrl);
        } else if (imageUrl.startsWith('/uploads/')) {
            localPath = path.resolve(process.cwd(), imageUrl.substring(1));
        }

        if (localPath && fs.existsSync(localPath)) {
            console.log(`[ImageLoaderService] Reading local reference file directly: ${localPath}`);
            const stats = await fs.promises.stat(localPath);
            if (stats.size > maxBytes) {
                throw new Error(`Image exceeds the ${Math.round(maxBytes / 1024 / 1024)} MB limit`);
            }
            return ensureAllowedSize(await fs.promises.readFile(localPath));
        }
    } catch (localErr: any) {
        console.warn('[ImageLoaderService] Local file read fallback failed, trying HTTP request:', localErr.message);
    }

    const response = await axios.get(imageUrl, {
        responseType: 'arraybuffer',
        proxy: false,
        timeout: 15_000,
        maxContentLength: maxBytes,
        maxBodyLength: maxBytes,
    });
    return ensureAllowedSize(Buffer.from(response.data));
};

export const addFreeWatermark = async (imageUrl: any, _userTier: any) => {
    return imageUrl;
};
