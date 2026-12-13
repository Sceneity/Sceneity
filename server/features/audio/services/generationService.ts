import pool from '../../../config/db.js';
import fs from 'fs/promises';
import fsSync from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { randomUUID } from 'crypto';
import axios from 'axios';
import { isGeneratedBinary } from '../../../services/generationBillingService.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const audioUploadsDir = path.resolve(__dirname, '../../../uploads/audio');

export const saveAudioGeneration = async ({
    userId, prompt, title, genre, audioUrl, coverUrl = null, duration, provider = 'elevenlabs',
    lyrics = '', generationTime, audioType = 'music', voiceId = null, settings = {}, metadata = {}, parentId = null
}: any) => {
    if (!userId) return { id: null, createdAt: new Date().toISOString() };

    try {
        const result = await pool.query(
            `INSERT INTO audio_generations (user_id, prompt, title, genre, audio_url, cover_url, duration, provider, lyrics, generation_time_ms, audio_type, voice_id, settings, metadata, parent_id)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15) RETURNING id, created_at`,
            [userId, prompt, title, genre, audioUrl, coverUrl, duration, provider, lyrics, generationTime, audioType, voiceId, JSON.stringify(settings || {}), JSON.stringify(metadata || {}), parentId]
        );
        return { id: result.rows[0].id, createdAt: result.rows[0].created_at };
    } catch (dbErr: any) {
        console.error('[AudioController] DB save error:', dbErr.message);
        return { id: null, createdAt: new Date().toISOString() };
    }
};

export const resolveLocalAudioPath = async (audioUrl: any, req: any) => {
    if (!audioUrl) throw new Error('Audio URL is required');
    const root = path.resolve(__dirname, '../../../');
    const urlStr = String(audioUrl).trim();

    // 1. Check for standard /uploads/ path in string
    const uploadsMatch = urlStr.match(/\/?uploads\/(.+)$/i);
    if (uploadsMatch) {
        const relativePart = uploadsMatch[0].replace(/^\/+/, '');
        const localPath = path.resolve(root, relativePart);
        if (fsSync.existsSync(localPath)) {
            return localPath;
        }
    }

    // 2. If it's a full URL
    if (/^https?:\/\//i.test(urlStr)) {
        // If it points to local/emulator host
        if (/(localhost|127\.0\.0\.1|10\.0\.2\.2)(:\d+)?\/uploads\//i.test(urlStr)) {
            const pathPart = urlStr.replace(/^https?:\/\/[^/]+\//i, '');
            const localPath = path.resolve(root, pathPart);
            if (fsSync.existsSync(localPath)) {
                return localPath;
            }
        }

        // External remote URL - download to temp buffer file
        try {
            await fs.mkdir(audioUploadsDir, { recursive: true });
            const tempFile = path.join(audioUploadsDir, `remote-${randomUUID().slice(0, 8)}.mp3`);
            const response = await axios.get(urlStr, { responseType: 'arraybuffer', timeout: 25000 });
            await fs.writeFile(tempFile, Buffer.from(response.data));
            return tempFile;
        } catch (downloadErr: any) {
            console.warn('[AudioService] Could not download remote audio:', downloadErr.message);
        }
    }

    // 3. Fallback pathname extraction
    try {
        const urlObj = new URL(urlStr, `http://${req?.headers?.host || 'localhost'}`);
        const cleanPath = decodeURIComponent(urlObj.pathname).replace(/^\/+/, '');
        const filePath = path.resolve(root, cleanPath);
        return filePath;
    } catch {
        return path.resolve(root, urlStr.replace(/^\/+/, ''));
    }
};

export const saveAudioBuffer = async (prefix: any, audioBuffer: any) => {
    if (!isGeneratedBinary(audioBuffer)) throw new Error('Audio provider returned empty audio data');
    await fs.mkdir(audioUploadsDir, { recursive: true });
    const fileName = `${prefix}-${randomUUID()}.mp3`;
    const filePath = path.join(audioUploadsDir, fileName);
    await fs.writeFile(filePath, Buffer.from(audioBuffer));
    return `/uploads/audio/${fileName}`;
};

export const saveAudioStream = async (prefix: any, stream: any) => {
    await fs.mkdir(audioUploadsDir, { recursive: true });
    const fileName = `${prefix}-${randomUUID()}.mp3`;
    const filePath = path.join(audioUploadsDir, fileName);

    await new Promise<void>((resolve, reject) => {
        const writer = fsSync.createWriteStream(filePath);
        stream.pipe(writer);
        writer.on('finish', resolve);
        writer.on('error', reject);
        stream.on('error', reject);
    });

    return `/uploads/audio/${fileName}`;
};

export const getAudioUploadsDir = () => audioUploadsDir;
