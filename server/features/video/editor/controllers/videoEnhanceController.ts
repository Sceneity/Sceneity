import fs from 'fs';
import path from 'path';
import { v4 as uuidv4 } from 'uuid';
import pool from '../../../../config/db.js';
import { CREDIT_COSTS } from '../../../../config/pricing.js';
import { chargeCreditsForRequest } from './creditUtils.js';
import { extractMetadata } from '../services/metadataService.js';
import { exportsDir, uploadUrlToPath } from '../services/paths.js';
import { createVideoEditorAsset, mapAssetRowToMedia } from '../repositories/videoEditorAssetRepository.js';
import { applyInterpolation60FPS } from '../services/ffmpegService.js';

async function ensureEnhanceTable() {
    await pool.query(`
        CREATE TABLE IF NOT EXISTS video_enhancement_jobs (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            project_id TEXT NOT NULL,
            clip_id TEXT NOT NULL,
            source_url TEXT NOT NULL,
            enhance_type TEXT NOT NULL,
            status TEXT DEFAULT 'pending',
            output_url TEXT,
            error_message TEXT,
            created_at TIMESTAMP DEFAULT NOW(),
            completed_at TIMESTAMP
        )
    `);
}

export async function generateInterpolation(req: any, res: any) {
    let jobId = null;

    try {
        const {
            sourceUrl,
            projectId = 'local-draft',
            clipId = 'source-video',
            targetFps = 60
        } = req.body;

        if (!sourceUrl) {
            return res.status(400).json({ error: 'Source video URL is required for frame interpolation.' });
        }

        fs.mkdirSync(exportsDir, { recursive: true });
        await ensureEnhanceTable();

        jobId = uuidv4();
        const inputPath = uploadUrlToPath(sourceUrl);

        if (!fs.existsSync(inputPath)) {
            return res.status(404).json({ error: `Source video file not found on server: ${sourceUrl}` });
        }

        const filename = `60fps-${Date.now()}-${jobId.slice(0, 8)}.mp4`;
        const outputPath = path.join(exportsDir, filename);
        const resultUrl = `/uploads/video-editor/exports/${filename}`;

        await pool.query(
            `INSERT INTO video_enhancement_jobs
             (id, project_id, clip_id, source_url, enhance_type, status)
             VALUES ($1, $2, $3, $4, 'interpolation_60fps', 'processing')`,
            [jobId, projectId, clipId, sourceUrl]
        );

        // Apply 60 FPS interpolation
        await applyInterpolation60FPS(inputPath, outputPath);

        const resultMetadata = await extractMetadata(outputPath);
        const size = fs.statSync(outputPath).size;
        const assetId = uuidv4();
        const assetData = {
            id: assetId,
            name: filename,
            originalName: '60 FPS Smooth Video',
            kind: 'video',
            mime: 'video/mp4',
            size,
            url: resultUrl,
            serverUrl: resultUrl,
            metadata: resultMetadata,
            createdAt: new Date().toISOString(),
            source: 'video_interpolation',
            jobId,
            sourceUrl,
            fps: targetFps
        };

        const savedAsset = await createVideoEditorAsset({
            id: assetId,
            projectId,
            type: 'generated_enhanced_video',
            url: resultUrl,
            assetData
        });

        await pool.query(
            `UPDATE video_enhancement_jobs
             SET status = 'completed', output_url = $1, completed_at = NOW()
             WHERE id = $2`,
            [resultUrl, jobId]
        );

        const creditResult = await chargeCreditsForRequest(
            req,
            CREDIT_COSTS.video_editor_interpolate || 25,
            'video_editor_interpolate'
        );

        return res.status(201).json({
            success: true,
            job: {
                id: jobId,
                projectId,
                clipId,
                status: 'completed',
                outputUrl: resultUrl,
                targetFps
            },
            media: mapAssetRowToMedia(savedAsset),
            ...creditResult
        });
    } catch (error: any) {
        console.error('Video Interpolation Error:', error);

        if (jobId) {
            try {
                await pool.query(
                    `UPDATE video_enhancement_jobs
                     SET status = 'failed', error_message = $1
                     WHERE id = $2`,
                    [error.message, jobId]
                );
            } catch {}
        }

        return res.status(error.status || 500).json({
            error: `Failed to interpolate video frames: ${error.message}`,
            creditsNeeded: error.creditsNeeded
        });
    }
}
