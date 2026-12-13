import express from 'express';
import { designImage } from '../image/controllers/generationController.js';
import { generateVideo } from '../video/controllers/generationController.js';
import { optionalAuth } from '../../middlewares/authMiddleware.js';
import pool from '../../config/db.js';

const router = express.Router();

const DEFAULT_FEED_LIMIT = 18;
const MAX_FEED_LIMIT = 48;
const FEED_CACHE_SECONDS = 30;
const MEMORY_CACHE_TTL_MS = 15 * 1000; // 15s in-memory TTL

// Server-side in-memory cache for blazing fast feed grid loading (< 5ms)
const feedCache: { items: any[] | null; timestamp: number; promise: Promise<any> | null } = {
    items: null,
    timestamp: 0,
    promise: null,
};

const toPublicMediaUrl = (req: any, value: any) => {
    const url = String(value || '').trim();
    if (!url) return '';
    if (/^(data:|blob:|https?:\/\/)/i.test(url)) return url;
    if (url.startsWith('//')) return `${req.protocol}:${url}`;

    const origin = process.env.PUBLIC_SERVER_URL || `${req.protocol}://${req.get('host')}`;
    if (url.startsWith('/')) return `${origin}${url}`;
    if (url.startsWith('uploads/')) return `${origin}/${url}`;

    return url;
};

const normalizeFeedItems = (req: any, items: any[] = []) => items.map(item => ({
    ...item,
    url: toPublicMediaUrl(req, item.url),
    poster_url: toPublicMediaUrl(req, item.poster_url || item.url)
}));

router.get('/feed', async (req: any, res: any) => {
    const requestedLimit = Number.parseInt(req.query.limit, 10);
    const limit = Math.min(Math.max(requestedLimit || DEFAULT_FEED_LIMIT, 1), MAX_FEED_LIMIT);
    const perSourceLimit = Math.max(limit, 24);

    try {
        const now = Date.now();

        // Serve instantly from in-memory cache if fresh
        if (feedCache.items && (now - feedCache.timestamp < MEMORY_CACHE_TTL_MS)) {
            res.set('Cache-Control', `public, max-age=${FEED_CACHE_SECONDS}, stale-while-revalidate=120`);
            return res.json({ success: true, items: normalizeFeedItems(req, feedCache.items.slice(0, limit)), cached: true });
        }

        // Thundering herd protection: reuse in-flight database query promise
        if (!feedCache.promise) {
            feedCache.promise = pool.query(
                `SELECT type, id, prompt, provider, style, url, poster_url, status, created_at
                 FROM (
                     SELECT *
                     FROM (
                         SELECT
                             'image' AS type,
                             id::text AS id,
                             prompt,
                             provider,
                             style,
                             image_url AS url,
                             image_url AS poster_url,
                             NULL::text AS status,
                             created_at
                         FROM image_generations
                         WHERE image_url IS NOT NULL AND image_url <> ''
                         ORDER BY created_at DESC
                         LIMIT $2
                     ) AS latest_images

                     UNION ALL

                     SELECT *
                     FROM (
                         SELECT
                             'video' AS type,
                             id::text AS id,
                             prompt,
                             provider,
                             style,
                             video_url AS url,
                             thumbnail_url AS poster_url,
                             status,
                             created_at
                         FROM video_generations
                         WHERE video_url IS NOT NULL AND video_url <> ''
                         ORDER BY created_at DESC
                         LIMIT $2
                     ) AS latest_videos
                 ) AS creations
                 ORDER BY created_at DESC
                 LIMIT $1`,
                [MAX_FEED_LIMIT, perSourceLimit],
            ).then(result => {
                feedCache.items = result.rows || [];
                feedCache.timestamp = Date.now();
                feedCache.promise = null;
                return feedCache.items;
            }).catch(err => {
                feedCache.promise = null;
                throw err;
            });
        }

        let rows;
        try {
            rows = await feedCache.promise;
        } catch (dbErr: any) {
            // Graceful degradation: serve stale memory cache if DB query fails
            if (feedCache.items) {
                console.warn('[CreateRoutes] Serving stale memory cache due to DB error:', dbErr.message);
                res.set('Cache-Control', 'no-cache');
                return res.json({ success: true, items: normalizeFeedItems(req, feedCache.items.slice(0, limit)), stale: true });
            }
            throw dbErr;
        }

        res.set('Cache-Control', `public, max-age=${FEED_CACHE_SECONDS}, stale-while-revalidate=120`);
        res.json({ success: true, items: normalizeFeedItems(req, (rows || []).slice(0, limit)) });
    } catch (err) {
        console.error('[CreateRoutes] Feed error:', err);
        res.status(500).json({ error: 'Failed to load creator feed', items: [] });
    }
});

router.post('/generate', optionalAuth, (req: any, res: any) => {
    const { mode = 'image', prompt, options = {} } = req.body;

    if (!prompt || !String(prompt).trim()) {
        return res.status(400).json({ error: 'Prompt is required' });
    }

    // Invalidate memory cache so newly generated creation shows up immediately on next feed request
    feedCache.timestamp = 0;

    if (mode === 'image') {
        const aspectRatio = options.aspectRatio || '1:1';
        let width = options.width || 1024;
        let height = options.height || 1024;
        if (!options.width || !options.height) {
            if (aspectRatio === '16:9') { width = 1280; height = 720; }
            else if (aspectRatio === '9:16') { width = 720; height = 1280; }
            else if (aspectRatio === '4:3') { width = 1024; height = 768; }
            else if (aspectRatio === '3:4') { width = 768; height = 1024; }
            else if (aspectRatio === '21:9') { width = 1536; height = 640; }
            else { width = 1024; height = 1024; }
        }
        req.body = {
            prompt,
            provider: options.provider,
            style: options.style || 'none',
            quality: options.quality || '720p',
            width,
            height,
            aspectRatio,
            negativePrompt: options.negativePrompt,
        };
        return designImage(req, res);
    }

    if (mode === 'video') {
        const aspectRatio = options.aspectRatio || '16:9';
        req.body = {
            prompt,
            provider: options.provider,
            style: options.style || 'none',
            duration: options.duration || 5,
            width: options.width || (aspectRatio === '9:16' ? 720 : 1280),
            height: options.height || (aspectRatio === '9:16' ? 1280 : 720),
            negativePrompt: options.negativePrompt,
            quality: options.quality || '720',
            includeAudio: Boolean(options.includeAudio),
            aspectRatio,
        };
        return generateVideo(req, res);
    }

    return res.status(400).json({ error: 'Mode must be image or video' });
});

export default router;


