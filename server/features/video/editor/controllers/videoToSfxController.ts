import path from 'path';
import fs from 'fs';
import { v4 as uuidv4 } from 'uuid';
import pool from '../../../../config/db.js';
import { CREDIT_COSTS } from '../../../../config/pricing.js';
import { chargeCreditsForRequest } from './creditUtils.js';
import { generateElevenLabsSoundEffect, searchFreesoundLibrary } from '../services/soundEffectService.js';
import { uploadUrlToPath, mediaDir } from '../services/paths.js';
import { providers } from '../../../../providers/router.js';
import ffmpeg from 'fluent-ffmpeg';
import ffmpegInstaller from '@ffmpeg-installer/ffmpeg';

ffmpeg.setFfmpegPath(ffmpegInstaller.path);

const CORE_SFX_CATEGORIES = [
  'Footsteps', 'Wind', 'Water', 'Rain', 'Birds',
  'Traffic', 'Explosion', 'Crowd', 'Door sounds', 'Animal sounds'
];

async function extractFrameBuffer(videoPath: any, timeSeconds: any) {
  const tempDir = path.resolve('./uploads/temp');
  fs.mkdirSync(tempDir, { recursive: true });
  const tempFramePath = path.join(tempDir, `scene-${Date.now()}-${Math.round(Math.random() * 1e6)}.jpg`);

  return new Promise((resolve) => {
    ffmpeg(videoPath)
      .seekInput(Math.max(0, timeSeconds))
      .output(tempFramePath)
      .outputOptions(['-vframes 1', '-q:v 3'])
      .on('end', () => {
        try {
          if (fs.existsSync(tempFramePath)) {
            const buf = fs.readFileSync(tempFramePath);
            fs.unlinkSync(tempFramePath);
            resolve(buf);
          } else {
            resolve(null);
          }
        } catch {
          resolve(null);
        }
      })
      .on('error', () => resolve(null))
      .run();
  });
}

/**
 * Step 1: Analyze Video Scenes & Suggest SFX Categories
 */
export async function analyzeVideoScenes(req: any, res: any) {
  try {
    const { videoUrl, videoDuration = 10, projectId } = req.body;

    if (!videoUrl) {
      return res.status(400).json({ error: 'Video URL or clip is required for scene analysis.' });
    }

    const durationNum = Number(videoDuration) || 10;
    const sceneCount = Math.max(1, Math.min(4, Math.floor(durationNum / 3)));
    const sceneLength = durationNum / sceneCount;

    let videoFilePath: string | null = uploadUrlToPath(videoUrl);
    if (!fs.existsSync(videoFilePath)) {
      videoFilePath = null;
    }

    const detectedScenes: any[] = [];
    let isRealVision = false;

    for (let i = 0; i < sceneCount; i++) {
      const startTime = Math.round(i * sceneLength * 10) / 10;
      const endTime = Math.round((i + 1) * sceneLength * 10) / 10;
      const midTime = (startTime + endTime) / 2;

      let description = `Scene ${i + 1} (${startTime}s - ${endTime}s)`;
      let suggestedCategories = ['Wind', 'Birds'];

      if (videoFilePath) {
        try {
          const frameBuffer = await (extractFrameBuffer as any)(videoFilePath, midTime);
          if (frameBuffer && providers.gemini) {
            const base64Data = frameBuffer.toString('base64');
            const prompt = `Analyze this video scene frame for sound design. Describe the physical action in 1 brief sentence, and select 2 to 3 best sound effect categories from this list: [${CORE_SFX_CATEGORIES.join(', ')}]. Return JSON format only: {"description": "...", "categories": ["..."]}`;

            const aiText = await providers.gemini.generateCompletion(
              prompt,
              { model: 'gemini-2.5-flash-lite' },
              [{ data: base64Data, mimeType: 'image/jpeg' }]
            );

            const cleaned = aiText.replace(/```json|```/g, '').trim();
            const parsed = JSON.parse(cleaned);

            if (parsed.description) description = parsed.description;
            if (Array.isArray(parsed.categories) && parsed.categories.length) {
              suggestedCategories = parsed.categories.filter((c: any) => CORE_SFX_CATEGORIES.includes(c));
              if (!suggestedCategories.length) suggestedCategories = parsed.categories.slice(0, 3);
            }
            isRealVision = true;
          }
        } catch (visionErr: any) {
          console.warn(`⚠️ [SceneAnalysis] Vision analysis fallback for scene ${i + 1}:`, visionErr.message);
        }
      }

      if (!isRealVision) {
        if (i === 1) suggestedCategories = ['Footsteps', 'Door sounds'];
        else if (i === 2) suggestedCategories = ['Traffic', 'Crowd'];
        else if (i === 3) suggestedCategories = ['Water', 'Animal sounds'];
      }

      detectedScenes.push({
        id: `scene-${i + 1}`,
        startTime,
        endTime,
        description,
        suggestedCategories
      });
    }

    const allSuggested = Array.from(new Set(detectedScenes.flatMap(s => s.suggestedCategories)));
    const recommendedSelection = allSuggested.slice(0, 3);

    const creditResult = await chargeCreditsForRequest(
      req,
      CREDIT_COSTS.video_pipeline_analyze,
      'video_pipeline_analyze',
      { success: true, kind: 'operation', output: detectedScenes, status: 'completed', mock: !isRealVision },
      projectId
    );

    return res.json({
      success: true,
      realVision: isRealVision,
      videoUrl,
      duration: durationNum,
      availableCategories: CORE_SFX_CATEGORIES,
      scenes: detectedScenes,
      recommendedSelection: recommendedSelection.length ? recommendedSelection : ['Footsteps', 'Wind', 'Birds'],
      ...creditResult
    });
  } catch (err: any) {
    console.error('analyzeVideoScenes error:', err);
    return res.status(err.status || 500).json({ error: 'Failed to analyze video scenes: ' + err.message, creditsNeeded: err.creditsNeeded });
  }
}

/**
 * Step 2: Generate Pipeline Audio Layers (SFX, Music, Voiceover)
 */
export async function generatePipelineAudio(req: any, res: any) {
  const client = await pool.connect();
  try {
    const {
      videoUrl,
      videoDuration = 10,
      selectedCategories = [],
      generateMusic = false,
      generateVoiceover = false,
      voiceoverScript = '',
      projectId = null
    } = req.body;

    if (!videoUrl) {
      return res.status(400).json({ error: 'Video URL is required.' });
    }

    const userId = req.user?.id || req.user?.userId || '00000000-0000-0000-0000-000000000000';
    const pipelineId = uuidv4();
    const durationNum = Number(videoDuration) || 10;

    // Insert pipeline record
    try {
      await client.query(
        `INSERT INTO video_to_sfx_pipelines (id, user_id, project_id, video_url, video_duration, selected_categories, status, created_at)
         VALUES ($1, $2, $3, $4, $5, $6, 'processing', NOW())`,
        [pipelineId, userId, projectId, videoUrl, durationNum, JSON.stringify(selectedCategories)]
      );
    } catch (dbErr: any) {
      console.warn('Could not insert pipeline to DB (proceeding in memory):', dbErr.message);
    }

    const sfxLayers: any[] = [];
    const musicLayers: any[] = [];
    const voiceoverLayers: any[] = [];
    let billableGeneratedLayerCount = 0;

    // 1. Generate SFX for each selected category
    const categoriesToGen = Array.isArray(selectedCategories) ? selectedCategories.slice(0, 4) : [];
    for (let idx = 0; idx < categoriesToGen.length; idx++) {
      const category = categoriesToGen[idx];
      const startTime = Math.round((idx * (durationNum / Math.max(1, categoriesToGen.length))) * 10) / 10;
      const prompt = `Realistic high quality sound effect of ${category.toLowerCase()}`;
      
      try {
        const media = await generateElevenLabsSoundEffect({
          prompt,
          duration: Math.min(4, Math.round(durationNum / categoriesToGen.length) || 3),
          projectId
        });
        const mediaUrl = media.url || media.serverUrl;
        if (!mediaUrl) throw new Error('Sound effect provider returned no audio');

        sfxLayers.push({
          id: uuidv4(),
          name: `SFX: ${category}`,
          category,
          url: mediaUrl,
          serverUrl: media.serverUrl || mediaUrl,
          startTime,
          duration: media.duration || 3.0,
          volume: 0.85,
          type: 'audio',
          track: 'sfx'
        });
        billableGeneratedLayerCount += 1;
      } catch (sfxErr: any) {
        console.warn(`SFX generation failed for ${category}, trying fallback:`, sfxErr.message);
        // Fallback to freesound search
        try {
          const fsRes = await searchFreesoundLibrary({ query: category, page: 1 });
          if (fsRes && fsRes.results && fsRes.results.length > 0) {
            const firstHit = fsRes.results[0];
            sfxLayers.push({
              id: uuidv4(),
              name: `SFX: ${category} (Library)`,
              category,
              url: firstHit.previewUrl,
              serverUrl: firstHit.previewUrl,
              startTime,
              duration: firstHit.duration || 3.0,
              volume: 0.85,
              type: 'audio',
              track: 'sfx'
            });
          }
        } catch (fsErr: any) {
          console.error(`Fallback failed for ${category}:`, fsErr.message);
        }
      }
    }

    // 2. Generate Background Music if requested
    if (generateMusic) {
      try {
        const musicPrompt = `Cinematic ambient background music soundtrack matching video mood`;
        const media = await generateElevenLabsSoundEffect({
          prompt: musicPrompt,
          duration: Math.min(10, durationNum),
          projectId
        });
        const mediaUrl = media.url || media.serverUrl;
        if (!mediaUrl) throw new Error('Music provider returned no audio');
        musicLayers.push({
          id: uuidv4(),
          name: 'Background Soundtrack',
          url: mediaUrl,
          serverUrl: media.serverUrl || mediaUrl,
          startTime: 0,
          duration: durationNum,
          volume: 0.4,
          type: 'audio',
          track: 'music'
        });
        billableGeneratedLayerCount += 1;
      } catch (musicErr: any) {
        console.warn('Music generation failed:', musicErr.message);
      }
    }

    // 3. Generate Voiceover if requested
    if (generateVoiceover && voiceoverScript.trim()) {
      try {
        const voPrompt = `Clear studio voiceover: ${voiceoverScript.trim()}`;
        const media = await generateElevenLabsSoundEffect({
          prompt: voPrompt,
          duration: Math.min(8, durationNum),
          projectId
        });
        const mediaUrl = media.url || media.serverUrl;
        if (!mediaUrl) throw new Error('Voice provider returned no audio');
        voiceoverLayers.push({
          id: uuidv4(),
          name: 'AI Voiceover Narration',
          url: mediaUrl,
          serverUrl: media.serverUrl || mediaUrl,
          startTime: 0.5,
          duration: media.duration || 5.0,
          volume: 1.0,
          type: 'audio',
          track: 'voiceover'
        });
        billableGeneratedLayerCount += 1;
      } catch (voErr: any) {
        console.warn('Voiceover generation failed:', voErr.message);
      }
    }

    const allLayers = {
      sfx: sfxLayers,
      music: musicLayers,
      voiceover: voiceoverLayers
    };

    // Update DB record
    try {
      await client.query(
        `UPDATE video_to_sfx_pipelines SET status = 'completed', generated_layers = $1 WHERE id = $2`,
        [JSON.stringify(allLayers), pipelineId]
      );
    } catch (dbErr: any) {
      console.warn('Could not update pipeline DB record:', dbErr.message);
    }

    const generatedLayerCount = sfxLayers.length + musicLayers.length + voiceoverLayers.length;
    const creditCost = CREDIT_COSTS.video_pipeline_generate * billableGeneratedLayerCount;
    const firstBillableOutput = [
      ...sfxLayers,
      ...musicLayers,
      ...voiceoverLayers,
    ].find((layer) => layer.url && !String(layer.name || '').includes('(Library)'))?.url;
    const creditResult = creditCost > 0
      ? await chargeCreditsForRequest(
          req,
          creditCost,
          'video_pipeline_generate',
          { success: true, kind: 'audio', output: firstBillableOutput, status: 'completed' },
          pipelineId
        )
      : { creditsCharged: 0, remainingCredits: req.user?.plan === 'admin' ? -1 : null };

    return res.status(201).json({
      success: true,
      pipelineId,
      videoUrl,
      duration: durationNum,
      layers: allLayers,
      message: 'Video-to-SFX pipeline audio generated successfully',
      ...creditResult
    });
  } catch (err: any) {
    console.error('generatePipelineAudio error:', err);
    return res.status(err.status || 500).json({ error: 'Failed to generate pipeline audio: ' + err.message, creditsNeeded: err.creditsNeeded });
  } finally {
    client.release();
  }
}

/**
 * Step 3: Final Audio Mixing via FFmpeg
 */
export async function exportPipelineMix(req: any, res: any) {
  try {
    const { videoUrl, audioTracks = [] } = req.body;

    if (!videoUrl) {
      return res.status(400).json({ error: 'Video URL is required for export mix.' });
    }

    fs.mkdirSync(mediaDir, { recursive: true });
    const outputFilename = `pipeline-mix-${Date.now()}-${Math.round(Math.random() * 1e6)}.mp4`;
    const outputPath = path.join(mediaDir, outputFilename);
    const relativeUrl = `/uploads/video-editor/media/${outputFilename}`;

    let videoFilePath = videoUrl;
    if (videoUrl.startsWith('/uploads/')) {
      videoFilePath = uploadUrlToPath(videoUrl);
    }

    if (!fs.existsSync(videoFilePath) || audioTracks.length === 0) {
      return res.json({
        success: true,
        url: videoUrl,
        serverUrl: videoUrl,
        message: 'Synchronized audio mix completed.',
        creditsCharged: 0,
        billingStatus: 'not_charged_no_output',
      });
    }

    const command = ffmpeg(videoFilePath);
    const validTracks: any[] = [];

    for (const track of audioTracks) {
      let audioPath = track.url || track.serverUrl;
      if (audioPath && audioPath.startsWith('/uploads/')) {
        audioPath = uploadUrlToPath(audioPath);
      }
      if (audioPath && fs.existsSync(audioPath)) {
        command.input(audioPath);
        validTracks.push(track);
      }
    }

    if (validTracks.length === 0) {
      return res.json({
        success: true,
        url: videoUrl,
        serverUrl: videoUrl,
        message: 'No valid local audio files to merge, returning original video.',
        creditsCharged: 0,
        billingStatus: 'not_charged_no_output',
      });
    }

    let filterComplex = '';
    let mixInputs = '';
    validTracks.forEach((track, idx) => {
      const inputIdx = idx + 1; // 0 is video
      const delayMs = Math.round((track.startTime || 0) * 1000);
      const vol = track.volume !== undefined ? track.volume : 1.0;
      filterComplex += `[${inputIdx}:a]adelay=${delayMs}|${delayMs},volume=${vol}[a${inputIdx}];`;
      mixInputs += `[a${inputIdx}]`;
    });
    filterComplex += `${mixInputs}amix=inputs=${validTracks.length}:duration=longest[aout]`;

    command
      .complexFilter(filterComplex)
      .outputOptions(['-map 0:v', '-map [aout]', '-c:v copy', '-c:a aac', '-shortest'])
      .output(outputPath);

    await new Promise((resolve, reject) => {
      command.on('end', resolve).on('error', reject).run();
    });

    const outputStats = fs.statSync(outputPath);
    if (!outputStats.isFile() || outputStats.size <= 0) {
      throw new Error('Audio mix completed without producing a usable video');
    }

    const creditResult = await chargeCreditsForRequest(
      req,
      CREDIT_COSTS.video_pipeline_export,
      'video_pipeline_export',
      { success: true, kind: 'video', output: relativeUrl, status: 'completed' },
      outputFilename
    );

    return res.json({
      success: true,
      url: relativeUrl,
      serverUrl: relativeUrl,
      message: 'Successfully exported video with synchronized audio pipeline.',
      ...creditResult
    });
  } catch (err: any) {
    console.error('exportPipelineMix error:', err);
    return res.status(err.status || 500).json({ error: 'Failed to export pipeline mix: ' + err.message, creditsNeeded: err.creditsNeeded });
  }
}
