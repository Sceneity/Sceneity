import path from 'path';
import fs from 'fs';
import { v4 as uuidv4 } from 'uuid';
import { renderVideo } from '../../features/video/editor/services/ffmpegService.js';
import { exportsDir } from '../../features/video/editor/services/paths.js';
import { createVideoEditorAsset } from '../../features/video/editor/repositories/videoEditorAssetRepository.js';
import { emitJobProgress, emitJobCompleted, emitJobFailed } from '../utils/progress.js';

export const processRenderJob = async (job: any) => {
    const { project, exportSettings = {}, userId, projectId } = job.data;
    const jobId = job.id;

    console.log(`🎬 [RenderProcessor] Starting video render job ${jobId} for user ${userId || 'anonymous'}`);
    fs.mkdirSync(exportsDir, { recursive: true });

    const ext = exportSettings.format || 'mp4';
    const filename = `export-${Date.now()}-${uuidv4().slice(0, 6)}.${ext}`;
    const outputPath = path.join(exportsDir, filename);

    emitJobProgress(userId, {
        jobId,
        queueName: 'render-compositing',
        status: 'processing',
        progress: 5,
        stage: 'initializing',
        message: 'Initializing video compositor...'
    });

    const onProgress = (percent: any) => {
        job.updateProgress(percent);
        emitJobProgress(userId, {
            jobId,
            queueName: 'render-compositing',
            status: 'processing',
            progress: percent,
            stage: 'rendering',
            message: `Rendering timeline: ${percent}%`
        });
    };

    try {
        await renderVideo(project, outputPath, exportSettings, onProgress);

        const downloadUrl = `/uploads/video-editor/exports/${filename}`;
        const assetId = uuidv4();
        const duration = Array.isArray(project.clips) && project.clips.length
            ? Math.max(...project.clips.map((clip: any) => (clip.start || 0) + (clip.duration || 0)))
            : project.duration || 0;

        const assetData = {
            id: assetId,
            name: project.name ? `${project.name} export` : 'Exported video',
            originalName: filename,
            url: downloadUrl,
            video: downloadUrl,
            kind: 'video',
            mime: exportSettings.format === 'webm' ? 'video/webm' : exportSettings.format === 'mov' ? 'video/quicktime' : 'video/mp4',
            metadata: {
                duration,
                resolution: exportSettings.resolution || null,
                format: exportSettings.format || 'mp4',
                hdr: exportSettings.hdr === true,
                alpha: exportSettings.alpha === true,
            },
            exportSettings,
            createdAt: new Date().toISOString(),
        };

        const exportAsset = await createVideoEditorAsset({
            id: assetId,
            projectId: projectId || project.id || 'local-draft',
            type: 'exported_video',
            url: downloadUrl,
            assetData
        });

        emitJobCompleted(userId, {
            jobId,
            queueName: 'render-compositing',
            result: {
                downloadUrl,
                asset: exportAsset
            }
        });

        return {
            downloadUrl,
            asset: exportAsset
        };
    } catch (error: any) {
        console.error(`❌ [RenderProcessor] Render failed for job ${jobId}:`, error);
        emitJobFailed(userId, {
            jobId,
            queueName: 'render-compositing',
            error: error.message
        });
        throw error;
    }
};
