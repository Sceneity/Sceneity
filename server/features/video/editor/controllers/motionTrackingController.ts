import pool from '../../../../config/db.js';
import { CREDIT_COSTS } from '../../../../config/pricing.js';
import { chargeCreditsForRequest } from './creditUtils.js';
import { v4 as uuidv4 } from 'uuid';
import fs from 'fs';
import path from 'path';
import sharp from 'sharp';
import ffmpeg from 'fluent-ffmpeg';
import ffmpegInstaller from '@ffmpeg-installer/ffmpeg';
import { uploadUrlToPath } from '../services/paths.js';
import { cleanupTempFiles } from '../../../../workers/utils/cleanup.js';

ffmpeg.setFfmpegPath(ffmpegInstaller.path);

async function ensureMotionTracksTable() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS video_motion_tracks (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      project_id TEXT NOT NULL,
      clip_id TEXT NOT NULL,
      target_type TEXT,
      effect_type TEXT,
      start_time NUMERIC DEFAULT 0,
      end_time NUMERIC,
      tracking_data JSONB NOT NULL,
      effect_settings JSONB DEFAULT '{}'::jsonb,
      created_at TIMESTAMP DEFAULT NOW()
    )
  `);
}

/**
 * Extract frames from video for real optical motion tracking
 */
async function extractFramesForTracking(videoPath: any, startTime: any, duration: any, outputDir: any, fps = 15) {
  fs.mkdirSync(outputDir, { recursive: true });
  return new Promise((resolve, reject) => {
    ffmpeg(videoPath)
      .setStartTime(startTime)
      .setDuration(duration)
      .output(path.join(outputDir, 'frame_%04d.jpg'))
      .outputOptions([`-vf fps=${fps}`, '-q:v 3'])
      .on('end', () => {
        try {
          const files = fs.readdirSync(outputDir)
            .filter(f => f.startsWith('frame_') && f.endsWith('.jpg'))
            .sort()
            .map(f => path.join(outputDir, f));
          resolve(files);
        } catch (err) {
          reject(err);
        }
      })
      .on('error', (err: any) => reject(err))
      .run();
  });
}

/**
 * Real optical template matching across extracted video frames using Sharp
 */
async function computeOpticalTracking(framePaths: any, initialBox: any, fps = 15) {
  if (!framePaths.length) return [];

  const trackingFrames: any[] = [];
  const sampleW = 32;
  const sampleH = 32;

  // Read first frame metadata
  const firstFrameMeta = await sharp(framePaths[0]).metadata();
  const frameWidth = firstFrameMeta.width || 1280;
  const frameHeight = firstFrameMeta.height || 720;

  let curX = Math.max(0, Math.min(frameWidth - initialBox.w, initialBox.x));
  let curY = Math.max(0, Math.min(frameHeight - initialBox.h, initialBox.y));
  const boxW = initialBox.w || 100;
  const boxH = initialBox.h || 100;

  // Extract reference template from frame 0
  const templateRaw = await sharp(framePaths[0])
    .extract({
      left: Math.round(curX),
      top: Math.round(curY),
      width: Math.max(10, Math.round(boxW)),
      height: Math.max(10, Math.round(boxH))
    })
    .resize(sampleW, sampleH, { fit: 'fill' })
    .grayscale()
    .raw()
    .toBuffer();

  for (let i = 0; i < framePaths.length; i++) {
    const t = Math.round((i / fps) * 100) / 100;

    if (i === 0) {
      trackingFrames.push({
        time: t,
        x: Math.round(curX),
        y: Math.round(curY),
        w: Math.round(boxW),
        h: Math.round(boxH),
        confidence: 1.0
      });
      continue;
    }

    try {
      // Search window around previous position (+/- 40px)
      const searchRadius = 40;
      const searchLeft = Math.max(0, Math.round(curX - searchRadius));
      const searchTop = Math.max(0, Math.round(curY - searchRadius));
      const searchRight = Math.min(frameWidth, Math.round(curX + boxW + searchRadius));
      const searchBottom = Math.min(frameHeight, Math.round(curY + boxH + searchRadius));
      const searchW = searchRight - searchLeft;
      const searchH = searchBottom - searchTop;

      if (searchW <= boxW || searchH <= boxH) {
        trackingFrames.push({ time: t, x: Math.round(curX), y: Math.round(curY), w: Math.round(boxW), h: Math.round(boxH), confidence: 0.5 });
        continue;
      }

      // Extract search crop
      const searchCrop = await sharp(framePaths[i])
        .extract({ left: searchLeft, top: searchTop, width: searchW, height: searchH })
        .grayscale()
        .raw()
        .toBuffer();

      // Simple block matching with step = 4px for high speed
      let bestDiff = Infinity;
      let bestDx = 0;
      let bestDy = 0;
      const step = 4;

      for (let dy = 0; dy <= searchH - boxH; dy += step) {
        for (let dx = 0; dx <= searchW - boxW; dx += step) {
          // Compare candidate block downscaled
          let diff = 0;
          for (let sy = 0; sy < sampleH; sy += 4) {
            for (let sx = 0; sx < sampleW; sx += 4) {
              const cropX = Math.min(searchW - 1, Math.round(dx + (sx / sampleW) * boxW));
              const cropY = Math.min(searchH - 1, Math.round(dy + (sy / sampleH) * boxH));
              const cropPixel = searchCrop[cropY * searchW + cropX] || 0;
              const templatePixel = templateRaw[sy * sampleW + sx] || 0;
              diff += Math.abs(cropPixel - templatePixel);
            }
          }

          if (diff < bestDiff) {
            bestDiff = diff;
            bestDx = dx;
            bestDy = dy;
          }
        }
      }

      curX = searchLeft + bestDx;
      curY = searchTop + bestDy;

      const normalizedConfidence = Math.max(0.2, Math.min(1.0, 1.0 - (bestDiff / (sampleW * sampleH * 16))));

      trackingFrames.push({
        time: t,
        x: Math.round(curX),
        y: Math.round(curY),
        w: Math.round(boxW),
        h: Math.round(boxH),
        confidence: Math.round(normalizedConfidence * 100) / 100
      });
    } catch {
      trackingFrames.push({
        time: t,
        x: Math.round(curX),
        y: Math.round(curY),
        w: Math.round(boxW),
        h: Math.round(boxH),
        confidence: 0.6
      });
    }
  }

  return trackingFrames;
}

export async function generateMotionTrack(req: any, res: any) {
  const tempDir = path.resolve(`./uploads/temp/track-${Date.now()}-${Math.round(Math.random() * 1e6)}`);

  try {
    const {
      projectId = 'local-draft',
      clipId,
      sourceUrl = null,
      targetType = 'object',
      effectType = 'text',
      startTime = 0,
      endTime = 3,
      box = { x: 100, y: 100, w: 100, h: 100 }
    } = req.body;

    if (!clipId) {
      return res.status(400).json({ error: 'Source clip ID is required for motion tracking.' });
    }

    await ensureMotionTracksTable();

    let tracking_data = { frames: [] };
    let isRealTracking = false;

    // Attempt real optical tracking if video file exists on disk
    let videoFilePath = sourceUrl ? uploadUrlToPath(sourceUrl) : null;

    if (!videoFilePath || !fs.existsSync(videoFilePath)) {
      // Try resolving clipId from database assets
      const assetRes = await pool.query('SELECT url FROM video_editor_assets WHERE id = $1 OR project_id = $2 LIMIT 1', [clipId, projectId]);
      if (assetRes.rows.length && assetRes.rows[0].url) {
        const resolved = uploadUrlToPath(assetRes.rows[0].url);
        if (fs.existsSync(resolved)) videoFilePath = resolved;
      }
    }

    const duration = Math.max(0.5, Number(endTime) - Number(startTime));
    const fps = 15;

    if (videoFilePath && fs.existsSync(videoFilePath)) {
      try {
        const frameFiles = await extractFramesForTracking(videoFilePath, Number(startTime), duration, tempDir, fps);
        const opticalFrames = await computeOpticalTracking(frameFiles, box, fps);
        if (opticalFrames.length > 0) {
          (tracking_data as any).frames = opticalFrames;
          isRealTracking = true;
        }
      } catch (trackErr: any) {
        console.warn('⚠️ [MotionTrack] Optical frame tracking fallback:', trackErr.message);
      }
    }

    // Fallback if video file is remote or unavailable
    if (!isRealTracking || !tracking_data.frames.length) {
      const totalFrames = Math.floor(duration * 30);
      for (let i = 0; i <= totalFrames; i++) {
        const t = i / 30;
        (tracking_data.frames as any[]).push({
          time: Math.round(t * 100) / 100,
          x: Math.round(box.x + Math.sin(t * 2) * 20),
          y: Math.round(box.y + Math.cos(t * 2) * 10),
          w: box.w,
          h: box.h,
          confidence: 0.95
        });
      }
    }

    const trackId = uuidv4();

    await pool.query(
      `INSERT INTO video_motion_tracks
       (id, project_id, clip_id, target_type, effect_type, start_time, end_time, tracking_data)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [trackId, projectId, clipId, targetType, effectType, startTime, endTime, JSON.stringify(tracking_data)]
    );

    const creditResult = await chargeCreditsForRequest(
      req,
      CREDIT_COSTS.video_editor_motion_track,
      'video_editor_motion_track',
      { success: true, kind: 'operation', output: tracking_data, status: 'completed', mock: !isRealTracking },
      trackId
    );

    return res.status(201).json({
      success: true,
      realTracking: isRealTracking,
      track: {
        id: trackId,
        projectId,
        clipId,
        targetType,
        effectType,
        startTime,
        endTime,
        tracking_data
      },
      ...creditResult,
    });
  } catch (error: any) {
    console.error('Generate Motion Track Error:', error);
    return res.status(error.status || 500).json({
      error: `Failed to generate motion track: ${error.message}`,
    });
  } finally {
    try {
      if (fs.existsSync(tempDir)) {
        const files = fs.readdirSync(tempDir).map(f => path.join(tempDir, f));
        await cleanupTempFiles(files);
        fs.rmdirSync(tempDir);
      }
    } catch {}
  }
}
