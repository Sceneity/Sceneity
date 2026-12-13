import fs from 'fs';
import path from 'path';
import { v4 as uuidv4 } from 'uuid';
import pool from '../../../../config/db.js';
import { CREDIT_COSTS } from '../../../../config/pricing.js';
import { chargeCreditsForRequest } from './creditUtils.js';
import { extractMetadata } from '../services/metadataService.js';
import { exportsDir, uploadUrlToPath } from '../services/paths.js';
import { createVideoEditorAsset, mapAssetRowToMedia } from '../repositories/videoEditorAssetRepository.js';
import { applyVideoBackgroundRemoval } from '../services/ffmpegService.js';

async function ensureBgRemovalTable() {
    await pool.query(`
        CREATE TABLE IF NOT EXISTS video_bg_removal_jobs (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            project_id TEXT NOT NULL,
            clip_id TEXT NOT NULL,
            source_url TEXT NOT NULL,
            format TEXT DEFAULT 'webm',
            key_color TEXT,
            background_color TEXT,
            status TEXT DEFAULT 'pending',
            output_url TEXT,
            error_message TEXT,
            created_at TIMESTAMP DEFAULT NOW(),
            completed_at TIMESTAMP
        )
    `);
}

export async function generateBgRemoval(req: any, res: any) {
    let jobId = null;

    try {
        const {
            sourceUrl,
            projectId = 'local-draft',
            clipId = 'source-video',
            format = 'webm',
            keyColor = '0x00FF00',
            similarity = 0.3,
            blend = 0.1,
            backgroundColor = '0x000000'
        } = req.body;

        if (!sourceUrl) {
            return res.status(400).json({ error: 'Source video URL is required for background removal.' });
        }

        fs.mkdirSync(exportsDir, { recursive: true });
        await ensureBgRemovalTable();

        jobId = uuidv4();
        const inputPath = uploadUrlToPath(sourceUrl);

        if (!fs.existsSync(inputPath)) {
            return res.status(404).json({ error: `Source video file not found on server: ${sourceUrl}` });
        }

        const ext = format === 'webm' ? 'webm' : 'mp4';
        const filename = `bgremove-${Date.now()}-${jobId.slice(0, 8)}.${ext}`;
        const outputPath = path.join(exportsDir, filename);
        const resultUrl = `/uploads/video-editor/exports/${filename}`;

        await pool.query(
            `INSERT INTO video_bg_removal_jobs
             (id, project_id, clip_id, source_url, format, key_color, background_color, status)
             VALUES ($1, $2, $3, $4, $5, $6, $7, 'processing')`,
            [jobId, projectId, clipId, sourceUrl, format, keyColor, backgroundColor]
        );

        // Apply video background removal
        await applyVideoBackgroundRemoval(inputPath, outputPath, {
            format,
            keyColor,
            similarity,
            blend,
            backgroundColor
        });

        const resultMetadata = await extractMetadata(outputPath);
        const size = fs.statSync(outputPath).size;
        const assetId = uuidv4();
        const assetData = {
            id: assetId,
            name: filename,
            originalName: format === 'webm' ? 'Transparent Alpha Video' : 'Chroma Keyed Video',
            kind: 'video',
            mime: format === 'webm' ? 'video/webm' : 'video/mp4',
            size,
            url: resultUrl,
            serverUrl: resultUrl,
            metadata: resultMetadata,
            createdAt: new Date().toISOString(),
            source: 'video_bg_removal',
            jobId,
            sourceUrl,
            format
        };

        const savedAsset = await createVideoEditorAsset({
            id: assetId,
            projectId,
            type: 'generated_bg_removed_video',
            url: resultUrl,
            assetData
        });

        await pool.query(
            `UPDATE video_bg_removal_jobs
             SET status = 'completed', output_url = $1, completed_at = NOW()
             WHERE id = $2`,
            [resultUrl, jobId]
        );

        const creditResult = await chargeCreditsForRequest(
            req,
            CREDIT_COSTS.video_editor_bg_removal || 30,
            'video_editor_bg_removal'
        );

        return res.status(201).json({
            success: true,
            job: {
                id: jobId,
                projectId,
                clipId,
                status: 'completed',
                outputUrl: resultUrl,
                format
            },
            media: mapAssetRowToMedia(savedAsset),
            ...creditResult
        });
    } catch (error: any) {
        console.error('Video Background Removal Error:', error);

        if (jobId) {
            try {
                await pool.query(
                    `UPDATE video_bg_removal_jobs
                     SET status = 'failed', error_message = $1
                     WHERE id = $2`,
                    [error.message, jobId]
                );
            } catch {}
        }

        return res.status(error.status || 500).json({
            error: `Failed to remove video background: ${error.message}`,
            creditsNeeded: error.creditsNeeded
        });
    }
}
