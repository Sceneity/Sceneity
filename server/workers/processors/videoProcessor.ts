import path from 'path';
import fs from 'fs';
import { v4 as uuidv4 } from 'uuid';
import { applyInterpolation60FPS, applyVideoBackgroundRemoval } from '../../features/video/editor/services/ffmpegService.js';
import { exportsDir, uploadUrlToPath } from '../../features/video/editor/services/paths.js';
import { extractMetadata } from '../../features/video/editor/services/metadataService.js';
import { createVideoEditorAsset } from '../../features/video/editor/repositories/videoEditorAssetRepository.js';
import { emitJobProgress, emitJobCompleted, emitJobFailed } from '../utils/progress.js';
import pool from '../../config/db.js';

export const processVideoJob = async (job: any) => {
    const { taskType, sourceUrl, projectId = 'local-draft', clipId = 'clip-1', userId, options = {} } = job.data;
    const jobId = job.id;

    console.log(`🎥 [VideoProcessor] Processing ${taskType} (Job: ${jobId})`);
    fs.mkdirSync(exportsDir, { recursive: true });

    emitJobProgress(userId, {
        jobId,
        queueName: 'video-processing',
        status: 'processing',
        progress: 10,
        stage: 'starting',
        message: `Processing video ${taskType}...`
    });

    const inputPath = uploadUrlToPath(sourceUrl);
    if (!fs.existsSync(inputPath)) {
        const err = new Error(`Source video not found: ${sourceUrl}`);
        emitJobFailed(userId, { jobId, queueName: 'video-processing', error: err.message });
        throw err;
    }

    try {
        let resultUrl = '';
        let filename = '';
        let assetData: Record<string, any> = {};

        if (taskType === 'interpolation_60fps') {
            filename = `60fps-${Date.now()}-${uuidv4().slice(0, 8)}.mp4`;
            const outputPath = path.join(exportsDir, filename);
            resultUrl = `/uploads/video-editor/exports/${filename}`;

            emitJobProgress(userId, {
                jobId,
                queueName: 'video-processing',
                status: 'processing',
                progress: 30,
                stage: 'interpolating',
                message: 'Synthesizing 60 FPS intermediate frames...'
            });

            await applyInterpolation60FPS(inputPath, outputPath);

            job.updateProgress(90);
            const metadata = await extractMetadata(outputPath);
            const size = fs.statSync(outputPath).size;

            assetData = {
                id: uuidv4(),
                name: filename,
                originalName: '60 FPS Smooth Video',
                kind: 'video',
                mime: 'video/mp4',
                size,
                url: resultUrl,
                metadata,
                source: 'video_interpolation',
                createdAt: new Date().toISOString()
            };
        } else if (taskType === 'bg_removal') {
            const ext = options.format === 'webm' ? 'webm' : 'mp4';
            filename = `bgremove-${Date.now()}-${uuidv4().slice(0, 8)}.${ext}`;
            const outputPath = path.join(exportsDir, filename);
            resultUrl = `/uploads/video-editor/exports/${filename}`;

            emitJobProgress(userId, {
                jobId,
                queueName: 'video-processing',
                status: 'processing',
                progress: 30,
                stage: 'chromakey',
                message: 'Extracting alpha transparency channel...'
            });

            await applyVideoBackgroundRemoval(inputPath, outputPath, options);

            job.updateProgress(90);
            const metadata = await extractMetadata(outputPath);
            const size = fs.statSync(outputPath).size;

            assetData = {
                id: uuidv4(),
                name: filename,
                originalName: options.format === 'webm' ? 'Transparent Alpha Video' : 'Chroma Keyed Video',
                kind: 'video',
                mime: options.format === 'webm' ? 'video/webm' : 'video/mp4',
                size,
                url: resultUrl,
                metadata,
                source: 'video_bg_removal',
                createdAt: new Date().toISOString()
            };
        } else {
            throw new Error(`Unsupported video task type: ${taskType}`);
        }

        const savedAsset = await createVideoEditorAsset({
            id: assetData.id,
            projectId,
            type: taskType,
            url: resultUrl,
            assetData
        });

        emitJobCompleted(userId, {
            jobId,
            queueName: 'video-processing',
            result: {
                url: resultUrl,
                asset: savedAsset
            }
        });

        return { url: resultUrl, asset: savedAsset };
    } catch (err: any) {
        console.error(`❌ [VideoProcessor] Job ${jobId} failed:`, err);
        emitJobFailed(userId, { jobId, queueName: 'video-processing', error: err.message });
        throw err;
    }
};
