import path from 'path';
import fs from 'fs';
import { v4 as uuidv4 } from 'uuid';
import { renderVideo } from '../services/ffmpegService.js';
import { exportsDir } from '../services/paths.js';
import { createVideoEditorAsset } from '../repositories/videoEditorAssetRepository.js';

export async function exportEditorVideo(req: any, res: any) {
  try {
    const project = req.body;
    const exportSettings = req.body.exportSettings || {};
    
    if (!project || !project.clips) {
      return res.status(400).json({ error: 'Invalid project data.' });
    }

    fs.mkdirSync(exportsDir, { recursive: true });

    const ext = exportSettings.format || 'mp4';
    const filename = `export-${Date.now()}-${uuidv4().slice(0, 6)}.${ext}`;
    const outputPath = path.join(exportsDir, filename);

    // Track progress if jobId is provided
    const jobId = exportSettings.jobId;
    if (jobId) {
      (global as any).exportProgress = (global as any).exportProgress || {};
      (global as any).exportProgress[jobId] = 0;
    }

    const onProgress = (percent: any) => {
      if (jobId) {
        (global as any).exportProgress[jobId] = percent;
      }
    };

    // Call our FFmpeg service
    await renderVideo(project, outputPath, exportSettings, onProgress);

    const downloadUrl = `/uploads/video-editor/exports/${filename}`;
    let exportAsset = null;

    try {
      const assetId = uuidv4();
      const projectId = project.id || 'local-draft';
      const duration = Array.isArray(project.clips) && project.clips.length
        ? Math.max(...project.clips.map((clip: any) => (clip.start || 0) + (clip.duration || 0)))
        : project.duration || 0;

      exportAsset = await createVideoEditorAsset({
        id: assetId,
        projectId,
        type: 'exported_video',
        url: downloadUrl,
        assetData: {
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
        },
      });
    } catch (assetError) {
      console.error('Failed to save exported video asset:', assetError);
    }

    res.status(200).json({
      success: true,
      downloadUrl,
      asset: exportAsset,
    });
  } catch (error: any) {
    console.error('Export Error:', error);
    res.status(500).json({ error: 'Failed to export video: ' + error.message });
  }
}

export async function getExportProgress(req: any, res: any) {
  const { jobId } = req.params;
  const progress = ((global as any).exportProgress && (global as any).exportProgress[jobId]) || 0;
  res.status(200).json({ progress });
}
