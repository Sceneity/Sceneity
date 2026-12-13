import fs from 'fs';
import path from 'path';
import { v4 as uuidv4 } from 'uuid';
import pool from '../../../../config/db.js';
import { CREDIT_COSTS } from '../../../../config/pricing.js';
import { chargeCreditsForRequest } from './creditUtils.js';
import { extractMetadata } from '../services/metadataService.js';
import { exportsDir, uploadUrlToPath } from '../services/paths.js';
import { createVideoEditorAsset, mapAssetRowToMedia } from '../repositories/videoEditorAssetRepository.js';
import { applyVideoInpainting } from '../services/ffmpegService.js';

async function ensureInpaintingTable() {
    await pool.query(`
        CREATE TABLE IF NOT EXISTS video_inpainting_jobs (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            project_id TEXT NOT NULL,
            clip_id TEXT NOT NULL,
            source_url TEXT NOT NULL,
            mask_url TEXT,
            bbox JSONB,
            status TEXT DEFAULT 'pending',
            output_url TEXT,
            error_message TEXT,
            created_at TIMESTAMP DEFAULT NOW(),
            completed_at TIMESTAMP
        )
    `);
}

export async function generateInpainting(req: any, res: any) {
    let jobId = null;

    try {
        const {
            sourceUrl,
            projectId = 'local-draft',
            clipId = 'source-video',
            bbox = { x: 50, y: 50, w: 120, h: 60 },
            maskUrl = null
        } = req.body;

        if (!sourceUrl) {
            return res.status(400).json({ error: 'Source video URL is required for inpainting.' });
        }

        fs.mkdirSync(exportsDir, { recursive: true });
        await ensureInpaintingTable();

        jobId = uuidv4();
        const inputPath = uploadUrlToPath(sourceUrl);

        if (!fs.existsSync(inputPath)) {
            return res.status(404).json({ error: `Source video file not found on server: ${sourceUrl}` });
        }

        const filename = `inpaint-${Date.now()}-${jobId.slice(0, 8)}.mp4`;
        const outputPath = path.join(exportsDir, filename);
        const resultUrl = `/uploads/video-editor/exports/${filename}`;

        await pool.query(
            `INSERT INTO video_inpainting_jobs
             (id, project_id, clip_id, source_url, mask_url, bbox, status)
             VALUES ($1, $2, $3, $4, $5, $6, 'processing')`,
            [jobId, projectId, clipId, sourceUrl, maskUrl, JSON.stringify(bbox)]
        );

        // Apply inpainting / delogo
        await applyVideoInpainting(inputPath, outputPath, bbox);

        const resultMetadata = await extractMetadata(outputPath);
        const size = fs.statSync(outputPath).size;
        const assetId = uuidv4();
        const assetData = {
            id: assetId,
            name: filename,
            originalName: 'Object Removed Video',
            kind: 'video',
            mime: 'video/mp4',
            size,
            url: resultUrl,
            serverUrl: resultUrl,
            metadata: resultMetadata,
            createdAt: new Date().toISOString(),
            source: 'video_inpainting',
            jobId,
            sourceUrl,
            bbox
        };

        const savedAsset = await createVideoEditorAsset({
            id: assetId,
            projectId,
            type: 'generated_inpainting_video',
            url: resultUrl,
            assetData
        });

        await pool.query(
            `UPDATE video_inpainting_jobs
             SET status = 'completed', output_url = $1, completed_at = NOW()
             WHERE id = $2`,
            [resultUrl, jobId]
        );

        const creditResult = await chargeCreditsForRequest(
            req,
            CREDIT_COSTS.video_editor_inpainting || 30,
            'video_editor_inpainting'
        );

        return res.status(201).json({
            success: true,
            job: {
                id: jobId,
                projectId,
                clipId,
                status: 'completed',
                outputUrl: resultUrl,
                bbox
            },
            media: mapAssetRowToMedia(savedAsset),
            ...creditResult
        });
    } catch (error: any) {
        console.error('Video Inpainting Error:', error);

        if (jobId) {
            try {
                await pool.query(
                    `UPDATE video_inpainting_jobs
                     SET status = 'failed', error_message = $1
                     WHERE id = $2`,
                    [error.message, jobId]
                );
            } catch {}
        }

        return res.status(error.status || 500).json({
            error: `Failed to process video inpainting: ${error.message}`,
            creditsNeeded: error.creditsNeeded
        });
    }
}
