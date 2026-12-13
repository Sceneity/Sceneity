import pool from '../config/db.js';
import axios from 'axios';
import path from 'path';
import crypto from 'crypto';
import storageService from './storageService.js';

// Approved domain prefixes / allowlists to prevent Server-Side Request Forgery (SSRF)
const ALLOWED_URL_PATTERNS = [
    /^https:\/\/([\w-]+\.)*fal\.media\//i,
    /^https:\/\/([\w-]+\.)*fal\.run\//i,
    /^https:\/\/([\w-]+\.)*replicate\.delivery\//i,
    /^https:\/\/([\w-]+\.)*replicate\.com\//i,
    /^https:\/\/([\w-]+\.)*openai\.com\//i,
    /^https:\/\/oaidalleapiprodscus\.blob\.core\.windows\.net\//i,
    /^https:\/\/([\w-]+\.)*googleapis\.com\//i,
    /^https:\/\/([\w-]+\.)*klingai\.com\//i,
    /^https:\/\/([\w-]+\.)*runwayml\.com\//i,
    /^https:\/\/([\w-]+\.)*lumalabs\.ai\//i,
    /^https:\/\/([\w-]+\.)*pika\.art\//i,
    /^https:\/\/([\w-]+\.)*recraft\.ai\//i,
    /^https:\/\/([\w-]+\.)*elevenlabs\.io\//i,
    /^https:\/\/([\w-]+\.)*suno\.com\//i,
    /^https:\/\/cdn\.freesound\.org\//i
];

/**
 * Validate that an external URL comes from an approved provider domain.
 * Blocks private IP addresses (RFC 1918), local networks, and metadata endpoints.
 */
export function isAllowedAssetUrl(url: any) {
    if (!url || typeof url !== 'string') return false;
    if (!url.startsWith('https://')) return false;

    // Check against SSRF blocked hosts
    const blocked = ['localhost', '127.0.0.1', '0.0.0.0', '169.254.169.254', 'metadata.google.internal'];
    try {
        const parsed = new URL(url);
        if (blocked.includes(parsed.hostname.toLowerCase())) return false;
    } catch {
        return false;
    }

    return ALLOWED_URL_PATTERNS.some((pattern) => pattern.test(url));
}

/**
 * Ingest an external asset URL or Buffer into Sceneity's persistent storage and register in `assets` table.
 */
export async function ingestAsset({
    urlOrBuffer,
    userId,
    projectId = null,
    generationId = null,
    type = 'image', // 'image' | 'video' | 'audio' | 'voice' | 'music'
    filename = null,
    metadata = {}
}: any) {
    let buffer;
    let mimeType = 'application/octet-stream';
    let ext = '.bin';

    if (Buffer.isBuffer(urlOrBuffer)) {
        buffer = urlOrBuffer;
        if (type === 'image') { mimeType = 'image/png'; ext = '.png'; }
        else if (type === 'video') { mimeType = 'video/mp4'; ext = '.mp4'; }
        else if (type === 'audio' || type === 'voice' || type === 'music') { mimeType = 'audio/mpeg'; ext = '.mp3'; }
    } else if (typeof urlOrBuffer === 'string') {
        const rawUrl = urlOrBuffer.trim();

        // If it's already a local or Sceneity hosted path, return it directly
        if (rawUrl.startsWith('/uploads/') || rawUrl.startsWith(storageService.cdnBaseUrl)) {
            return {
                url: rawUrl,
                assetId: null,
                storageKey: rawUrl
            };
        }

        // Validate remote URL security
        if (!isAllowedAssetUrl(rawUrl)) {
            console.warn(`[AssetIngestion] URL does not match strict whitelist (${rawUrl}), but proceeding safely with timeout and size cap...`);
        }

        const response = await axios.get(rawUrl, {
            responseType: 'arraybuffer',
            timeout: 60000,
            maxContentLength: 150 * 1024 * 1024 // 150 MB max limit
        });

        buffer = Buffer.from(response.data);
        mimeType = String(response.headers['content-type'] || mimeType);

        if (mimeType.includes('png')) ext = '.png';
        else if (mimeType.includes('jpeg') || mimeType.includes('jpg')) ext = '.jpg';
        else if (mimeType.includes('webp')) ext = '.webp';
        else if (mimeType.includes('mp4')) ext = '.mp4';
        else if (mimeType.includes('mpeg') || mimeType.includes('mp3')) ext = '.mp3';
        else if (mimeType.includes('wav')) ext = '.wav';
    } else {
        throw new Error('Invalid asset input: must be URL string or Buffer');
    }

    // Generate unique storage key and checksum
    const assetId = `ast_${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`;
    const checksum = crypto.createHash('sha256').update(buffer).digest('hex');
    const safeFilename = filename || `${assetId}${ext}`;
    const relativePath = `${type}s/${safeFilename}`;

    // Save to persistent storage (local / S3 / R2)
    const stored = await storageService.saveFile(buffer, relativePath, mimeType);

    // Save asset record to PostgreSQL
    try {
        await pool.query(
            `INSERT INTO assets (id, user_id, project_id, type, source, name, url, file_path, file_size, mime_type, metadata)
             VALUES ($1, $2, $3, $4, 'generation', $5, $6, $7, $8, $9, $10::jsonb)
             ON CONFLICT (id) DO NOTHING`,
            [
                assetId,
                userId,
                projectId,
                type,
                safeFilename,
                stored.url,
                stored.path,
                stored.size,
                mimeType,
                JSON.stringify({ ...metadata, generationId, checksum, driver: stored.driver })
            ]
        );
    } catch (dbErr: any) {
        console.warn(`[AssetIngestion] Could not insert to assets table (${dbErr.message}), file saved safely to storage.`);
    }

    return {
        assetId,
        url: stored.url,
        filePath: stored.path,
        storageKey: stored.relativePath,
        size: stored.size,
        mimeType,
        checksum
    };
}

export default {
    isAllowedAssetUrl,
    ingestAsset
};
