import axios from 'axios';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const MIME_TO_EXT = {
    'image/png': '.png',
    'image/jpeg': '.jpg',
    'image/jpg': '.jpg',
    'image/webp': '.webp',
    'image/gif': '.gif',
    'image/svg+xml': '.svg',
    'video/mp4': '.mp4',
    'video/webm': '.webm',
    'video/quicktime': '.mov',
    'audio/mpeg': '.mp3',
    'audio/mp3': '.mp3',
    'audio/wav': '.wav',
    'audio/ogg': '.ogg',
};

/**
 * Proxy download to bypass CORS and force attachment
 * GET /api/upload/proxy-download?url=...&filename=...
 */
export const proxyDownload = async (req: any, res: any) => {
    try {
        const { url, filename } = req.query;
        if (!url) {
            return res.status(400).json({ error: 'URL is required' });
        }

        const decodedUrl = decodeURIComponent(url);

        // Check if URL points to a local upload
        const uploadsIdx = decodedUrl.indexOf('/uploads/');
        const isLocalUpload = uploadsIdx !== -1 || decodedUrl.startsWith('uploads/');

        if (isLocalUpload) {
            const relPath = uploadsIdx !== -1
                ? decodedUrl.slice(uploadsIdx + '/uploads/'.length)
                : decodedUrl.replace(/^uploads[\/\\]/, '');

            const safeRelPath = relPath.replace(/\.\./g, '').replace(/^[\\\/]+/, '');
            const localDiskPath = path.join(__dirname, '..', 'uploads', safeRelPath);

            if (fs.existsSync(localDiskPath)) {
                const baseName = filename || path.basename(localDiskPath);
                res.setHeader('Access-Control-Allow-Origin', '*');
                return res.download(localDiskPath, baseName);
            }
        }

        // External URL download
        if (!/^https?:\/\//i.test(decodedUrl)) {
            return res.status(400).json({ error: 'Invalid URL format' });
        }

        const response = await axios({
            method: 'get',
            url: decodedUrl,
            responseType: 'stream',
            timeout: 30000,
            maxRedirects: 5,
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
                'Accept': 'image/*,video/*,audio/*,*/*'
            }
        });

        const contentType = String(response.headers['content-type'] || '').split(';')[0]?.trim() || 'application/octet-stream';
        res.setHeader('Content-Type', contentType);
        res.setHeader('Access-Control-Allow-Origin', '*');

        let rawBaseName = filename || decodedUrl.split('/').pop()?.split('?')[0] || 'creation';
        if (!rawBaseName.includes('.')) {
            const ext = (MIME_TO_EXT as Record<string, string>)[contentType] || (contentType.startsWith('image/') ? '.png' : (contentType.startsWith('video/') ? '.mp4' : ''));
            rawBaseName = `${rawBaseName}${ext}`;
        }

        res.setHeader('Content-Disposition', `attachment; filename="${rawBaseName}"`);

        response.data.pipe(res);

        response.data.on('error', (err: any) => {
            console.error('[DownloadProxy] Stream error:', err.message);
            if (!res.headersSent) {
                res.status(500).send('Stream error during download');
            }
        });

    } catch (err: any) {
        console.error('[DownloadProxy] Error:', err.message);
        if (!res.headersSent) {
            res.status(500).json({ 
                error: 'Failed to proxy download', 
                details: err.response?.statusText || err.message 
            });
        }
    }
};
