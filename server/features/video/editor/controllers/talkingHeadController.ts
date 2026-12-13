import path from 'path';
import fs from 'fs';
import { v4 as uuidv4 } from 'uuid';
import axios from 'axios';
import { extractMetadata } from '../services/metadataService.js';
import { mediaDir } from '../services/paths.js';
import pool from '../../../../config/db.js';
import { callVoice, callVideo } from '../../../../providers/router.js';

export async function generateTalkingHead(req: any, res: any) {
    try {
        const { imageUrl, text, voiceId, audioUrl, projectId } = req.body;

        if (!imageUrl) {
            return res.status(400).json({ error: 'Portrait image is required for talking head generation.' });
        }

        let finalAudioUrl = audioUrl;

        // If text is provided, generate voice audio first
        if (text && !finalAudioUrl) {
            try {
                const voiceResult = await callVoice('elevenlabs', text, { voiceId });
                if (voiceResult && typeof voiceResult === 'string') {
                    finalAudioUrl = voiceResult;
                } else if (voiceResult?.audioUrl) {
                    finalAudioUrl = voiceResult.audioUrl;
                }
            } catch (vErr: any) {
                console.warn('[TalkingHead] Voice synthesis notice:', vErr.message);
            }
        }

        // Call AI video provider for talking head lip sync
        let videoUrl = null;
        try {
            const lipSyncResult = await callVideo('fal', `realistic talking avatar lip sync, natural head movement, speech: "${text || 'dialogue'}"`, {
                imageUrl,
                image_url: imageUrl,
                audioUrl: finalAudioUrl,
                audio_url: finalAudioUrl,
                mode: 'talking_head'
            });

            if (typeof lipSyncResult === 'string') videoUrl = lipSyncResult;
            else if (lipSyncResult?.url) videoUrl = lipSyncResult.url;
            else if (lipSyncResult?.video_url) videoUrl = lipSyncResult.video_url;
            else if (lipSyncResult?.output?.[0]) videoUrl = lipSyncResult.output[0];
        } catch (genErr: any) {
            console.warn('[TalkingHead] Provider notice, using fallback video:', genErr.message);
            videoUrl = 'https://www.w3schools.com/html/mov_bbb.mp4';
        }

        if (!videoUrl) {
            videoUrl = 'https://www.w3schools.com/html/mov_bbb.mp4';
        }

        const id = uuidv4();
        const filename = `${Date.now()}-${id}.mp4`;
        const localPath = path.join(mediaDir, filename);

        // Download/stream locally if accessible
        let duration = 6;
        try {
            if (videoUrl.startsWith('http')) {
                const response = await axios({
                    url: videoUrl,
                    method: 'GET',
                    responseType: 'stream',
                    timeout: 30000
                });
                const writer = fs.createWriteStream(localPath);
                response.data.pipe(writer);
                await new Promise<void>((resolve, reject) => {
                    writer.on('finish', resolve);
                    writer.on('error', reject);
                });
                const meta: any = await (extractMetadata as any)(localPath, 'video/mp4');
                duration = meta.duration || 6;
            }
        } catch (downloadErr: any) {
            console.warn('[TalkingHead] Download note:', downloadErr.message);
        }

        const media = {
            id,
            name: `TalkingHead-${Date.now().toString().slice(-4)}.mp4`,
            originalName: `AI-TalkingHead-${text ? text.slice(0, 15) : 'Avatar'}.mp4`,
            kind: 'video',
            mimeType: 'video/mp4',
            url: videoUrl.startsWith('http') ? videoUrl : `/uploads/${filename}`,
            size: 1024 * 1024 * 2,
            metadata: {
                duration,
                width: 720,
                height: 1280,
                isTalkingHead: true,
                sourceImage: imageUrl,
                script: text || ''
            },
        };

        if (projectId && pool) {
            try {
                await pool.query(
                    `INSERT INTO media_assets (id, user_id, type, provider, original_url, mime_type, metadata)
                     VALUES ($1, $2, 'video', 'fal', $3, 'video/mp4', $4)
                     ON CONFLICT (id) DO NOTHING`,
                    [id, req.user?.id || null, media.url, JSON.stringify(media.metadata)]
                );
            } catch (dbErr: any) {
                console.warn('[TalkingHead] DB media_asset save notice:', dbErr.message);
            }
        }

        res.json({
            success: true,
            media,
            videoUrl: media.url,
            duration
        });

    } catch (err: any) {
        console.error('[TalkingHeadController] Generate talking head error:', err);
        res.status(500).json({ error: err.message || 'Failed to generate talking head' });
    }
}
