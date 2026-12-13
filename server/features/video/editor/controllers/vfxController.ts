import fs from 'fs';
import path from 'path';
import ffmpeg from 'fluent-ffmpeg';
import ffmpegInstaller from '@ffmpeg-installer/ffmpeg';
import { v4 as uuidv4 } from 'uuid';
import { fileURLToPath } from 'url';

import pool from '../../../../config/db.js';
import { CREDIT_COSTS } from '../../../../config/pricing.js';
import { chargeCreditsForRequest } from './creditUtils.js';
import { extractMetadata } from '../services/metadataService.js';
import { exportsDir, uploadUrlToPath } from '../services/paths.js';
import { createVideoEditorAsset, mapAssetRowToMedia } from '../repositories/videoEditorAssetRepository.js';

ffmpeg.setFfmpegPath(ffmpegInstaller.path);

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const UPLOADS_DIR = path.join(__dirname, '../../../../uploads');
const VFX_DIR = path.join(UPLOADS_DIR, 'vfx_assets');

if (!fs.existsSync(VFX_DIR)) {
  fs.mkdirSync(VFX_DIR, { recursive: true });
}

function ensureVfxAsset(effectName: any) {
  return new Promise((resolve, reject) => {
    const filename = `${String(effectName)
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '_')}.webm`;
    const filepath = path.join(VFX_DIR, filename);
    const assetUrl = `/uploads/vfx_assets/${filename}`;

    if (fs.existsSync(filepath)) {
      resolve(assetUrl);
      return;
    }

    const escapedText = String(effectName)
      .toUpperCase()
      .replace(/'/g, "'\\''")
      .replace(/:/g, '\\:');

    ffmpeg()
      .input('color=c=black@0:s=1280x720:d=10:r=30')
      .inputFormat('lavfi')
      .complexFilter([
        `drawtext=text='${escapedText}':fontcolor=white:fontsize=80:x=(w-text_w)/2:y=(h-text_h)/2+60*sin(t*3):shadowcolor=blue@0.8:shadowx=2:shadowy=2`,
      ])
      .outputOptions([
        '-c:v libvpx-vp9',
        '-pix_fmt yuva420p',
        '-auto-alt-ref 0',
        '-b:v 2M',
      ])
      .save(filepath)
      .on('end', () => resolve(assetUrl))
      .on('error', reject);
  });
}

export async function generateVfx(req: any, res: any) {
  try {
    const {
      effect,
      startTime = 0,
      endTime = 5,
      count,
      size,
      speed,
      color,
      tracking,
      projectId = 'local-draft',
    } = req.body;

    if (!effect) {
      return res.status(400).json({ error: 'Effect name is required' });
    }

    const duration = Math.max(0.5, Number(endTime) - Number(startTime));
    const assetUrl = await ensureVfxAsset(effect);
    const settingsJson = JSON.stringify({ amount: count, size, speed, color, tracking });
    const id = uuidv4();

    try {
      await pool.query(
        `INSERT INTO video_effects (id, project_id, effect_type, prompt, start_time, end_time, settings_json, asset_url)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
        [id, projectId, effect, effect, startTime, endTime, settingsJson, assetUrl]
      );
    } catch (dbError: any) {
      console.warn('Could not save generated VFX layer:', dbError.message);
    }

    const creditResult = await chargeCreditsForRequest(
      req,
      CREDIT_COSTS.video_editor_vfx,
      'video_editor_vfx'
    );

    return res.status(200).json({
      id,
      name: effect,
      url: assetUrl,
      duration,
      start: Number(startTime) || 0,
      settings: { amount: count, size, speed, color, tracking },
      position: tracking ? { mode: 'track_person' } : { mode: 'center' },
      ...creditResult,
    });
  } catch (error: any) {
    console.error('VFX layer generation error:', error);
    return res.status(error.status || 500).json({ error: 'Failed to generate VFX', creditsNeeded: error.creditsNeeded });
  }
}

const PRESETS = new Set([
  'butterfly',
  'fire_aura',
  'smoke',
  'magic_portal',
  'lightning',
  'rain',
  'glitch',
  'anime_power_up',
  'color_grading',
  'cinematic_glow',
]);

function clampNumber(value: any, fallback: any, min: any, max: any) {
  const next = Number(value);
  if (!Number.isFinite(next)) return fallback;
  return Math.min(max, Math.max(min, next));
}

function enableExpr(startTime: any, endTime: any) {
  return `between(t\\,${startTime}\\,${endTime})`;
}

function buildPresetFilters(effectType: any, startTime: any, endTime: any, strength: any) {
  const enable = enableExpr(startTime, endTime);
  const strong = Math.max(0.15, strength);

  switch (effectType) {
    case 'butterfly':
      return [
        `drawbox=x='w*0.35+sin(t*3)*w*0.18':y='h*0.35+cos(t*4)*h*0.16':w=${Math.round(42 + strong * 34)}:h=${Math.round(18 + strong * 18)}:color=0x3b82f6@${0.2 + strong * 0.35}:t=fill:enable='${enable}'`,
        `drawbox=x='w*0.55+cos(t*3.4)*w*0.16':y='h*0.42+sin(t*3)*h*0.13':w=${Math.round(34 + strong * 28)}:h=${Math.round(16 + strong * 14)}:color=0x67e8f9@${0.18 + strong * 0.3}:t=fill:enable='${enable}'`,
        `eq=saturation=${1 + strong * 0.35}:brightness=${strong * 0.025}:enable='${enable}'`,
      ];

    case 'fire_aura':
      return [
        `eq=saturation=${1 + strong * 0.75}:contrast=${1 + strong * 0.18}:brightness=${strong * 0.04}:enable='${enable}'`,
        `colorbalance=rm=${strong * 0.25}:gm=${strong * 0.06}:bm=-${strong * 0.18}:enable='${enable}'`,
        `vignette=PI/${3.2 - strong * 0.8}:enable='${enable}'`,
      ];

    case 'smoke':
      return [
        `gblur=sigma=${0.9 + strong * 1.7}:enable='${enable}'`,
        `eq=saturation=${1 - strong * 0.45}:contrast=${1 - strong * 0.12}:brightness=${strong * 0.015}:enable='${enable}'`,
        `noise=alls=${Math.round(6 + strong * 14)}:allf=t+u:enable='${enable}'`,
      ];

    case 'lightning':
      return [
        `eq=contrast=${1 + strong * 0.25}:brightness=${strong * 0.08}:enable='${enable}'`,
        `colorbalance=rm=-${strong * 0.08}:gm=${strong * 0.04}:bm=${strong * 0.28}:enable='${enable}'`,
        `drawbox=x='w*0.48+sin(t*18)*w*0.08':y=0:w=${Math.round(8 + strong * 12)}:h=h:color=0xe0f2fe@${0.25 + strong * 0.3}:t=fill:enable='${enable}'`,
      ];

    case 'glitch':
      return [
        `rgbashift=rh=${Math.round(4 + strong * 10)}:bh=-${Math.round(4 + strong * 10)}:enable='${enable}'`,
        `noise=alls=${Math.round(8 + strong * 22)}:allf=t+u:enable='${enable}'`,
        `eq=contrast=${1 + strong * 0.2}:saturation=${1 + strong * 0.25}:enable='${enable}'`,
      ];

    case 'cinematic_glow':
    default:
      return [
        `eq=contrast=${1 + strong * 0.14}:saturation=${1 + strong * 0.12}:brightness=${strong * 0.035}:enable='${enable}'`,
        `gblur=sigma=${0.35 + strong * 0.9}:enable='${enable}'`,
        `vignette=PI/${4 - strong}:enable='${enable}'`,
      ];
  }
}

function processVideo(inputPath: any, outputPath: any, options: any) {
  return new Promise((resolve, reject) => {
    ffmpeg(inputPath)
      .videoFilters(
        buildPresetFilters(
          options.effectType,
          options.startTime,
          options.endTime,
          options.strength
        )
      )
      .outputOptions([
        '-c:v libx264',
        '-preset fast',
        '-pix_fmt yuv420p',
        '-c:a aac',
        '-b:a 192k',
        '-movflags +faststart',
      ])
      .save(outputPath)
      .on('end', () => resolve(outputPath))
      .on('error', reject);
  });
}

async function ensureVfxTables() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS video_vfx_jobs (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      project_id TEXT NOT NULL,
      clip_id TEXT NOT NULL,
      effect_type TEXT,
      prompt TEXT,
      start_time NUMERIC,
      end_time NUMERIC,
      mask_url TEXT,
      mask_mode TEXT,
      vfx_mode TEXT,
      intensity NUMERIC,
      status TEXT DEFAULT 'pending',
      output_url TEXT,
      error_message TEXT,
      created_at TIMESTAMP DEFAULT NOW(),
      completed_at TIMESTAMP
    )
  `);
}

export async function applyVideoVfx(req: any, res: any) {
  let jobId = null;

  try {
    const uploadedFile = req.file;
    const sourceUrl = String(req.body.sourceUrl || '').trim();

    if (!uploadedFile && !sourceUrl) {
      return res.status(400).json({ error: 'Video file or source video URL is required.' });
    }

    fs.mkdirSync(exportsDir, { recursive: true });
    await ensureVfxTables();

    const inputPath = uploadedFile ? uploadedFile.path : uploadUrlToPath(sourceUrl);
    const metadata: any = await extractMetadata(inputPath);
    const duration = Number(metadata.duration) || 0;

    const startTime = clampNumber(req.body.startTime, 0, 0, duration || 3600);
    const endFallback = duration ? Math.min(duration, startTime + 4) : startTime + 4;
    const endTime = clampNumber(
      req.body.endTime,
      endFallback,
      startTime + 0.25,
      duration || 3600
    );

    const effectType = PRESETS.has(req.body.effectType)
      ? req.body.effectType
      : 'cinematic_glow';

    const strength = clampNumber(req.body.strength ?? req.body.intensity, 0.8, 0, 1);
    const prompt = String(req.body.prompt || '').trim();
    const projectId = String(req.body.projectId || 'local-draft');
    const clipId = String(req.body.clipId || 'source-video');
    const maskMode = String(req.body.maskMode || 'none');
    const vfxMode = String(req.body.vfxMode || 'overlay');
    const maskUrl = req.body.maskUrl ? String(req.body.maskUrl) : null;

    jobId = uuidv4();
    const filename = `vfx-${Date.now()}-${jobId.slice(0, 8)}.mp4`;
    const outputPath = path.join(exportsDir, filename);

    const originalUrl = uploadedFile
      ? `/uploads/video-editor/media/${path.basename(uploadedFile.filename)}`
      : sourceUrl;
    const resultUrl = `/uploads/video-editor/exports/${filename}`;

    await pool.query(
      `INSERT INTO video_vfx_jobs
       (id, project_id, clip_id, effect_type, prompt, start_time, end_time, mask_url, mask_mode, vfx_mode, intensity, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, 'processing')`,
      [jobId, projectId, clipId, effectType, prompt, startTime, endTime, maskUrl, maskMode, vfxMode, strength]
    );

    await processVideo(inputPath, outputPath, {
      effectType,
      startTime,
      endTime,
      strength,
    });

    const resultMetadata = await extractMetadata(outputPath);
    const size = fs.statSync(outputPath).size;
    const assetId = uuidv4();
    const assetData = {
      id: assetId,
      name: filename,
      originalName: `VFX ${effectType.replace(/_/g, ' ')}`,
      kind: 'video',
      mime: 'video/mp4',
      size,
      url: resultUrl,
      serverUrl: resultUrl,
      metadata: resultMetadata,
      createdAt: new Date().toISOString(),
      source: 'video_vfx',
      jobId,
      effectType,
      prompt,
      startTime,
      endTime,
      maskMode,
      vfxMode,
      sourceUrl: originalUrl,
    };

    const savedAsset = await createVideoEditorAsset({
      id: assetId,
      projectId,
      type: 'generated_vfx_video',
      url: resultUrl,
      assetData,
    });

    await pool.query(
      `UPDATE video_vfx_jobs
       SET status = 'completed', output_url = $1, completed_at = NOW()
       WHERE id = $2`,
      [resultUrl, jobId]
    );

    const creditResult = await chargeCreditsForRequest(
      req,
      CREDIT_COSTS.video_editor_vfx_apply,
      'video_editor_vfx_apply'
    );

    return res.status(201).json({
      success: true,
      job: {
        id: jobId,
        projectId,
        clipId,
        effectType,
        prompt,
        startTime,
        endTime,
        maskMode,
        vfxMode,
        intensity: strength,
        status: 'completed',
        outputUrl: resultUrl,
      },
      media: mapAssetRowToMedia(savedAsset),
      note: prompt
        ? 'Prompt and mask settings saved. This MVP uses local FFmpeg VFX presets while AI provider integration can be added behind the same job table.'
        : undefined,
      ...creditResult,
    });
  } catch (error: any) {
    console.error('Apply VFX Error:', error);

    if (jobId) {
      try {
        await pool.query(
          `UPDATE video_vfx_jobs
           SET status = 'failed', error_message = $1
           WHERE id = $2`,
          [error.message, jobId]
        );
      } catch {}
    }

    return res.status(error.status || 500).json({
      error: `Failed to apply VFX: ${error.message}`,
      creditsNeeded: error.creditsNeeded,
    });
  }
}
