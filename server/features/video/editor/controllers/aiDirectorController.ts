import pool from '../../../../config/db.js';
import { randomUUID } from 'crypto';
import { CREDIT_COSTS } from '../../../../config/pricing.js';
import { chargeCreditsForRequest } from './creditUtils.js';

const normalizeDirectorSettings = ({ prompt = '', stylePreset = 'Cinematic', options = {}, directorSettings = {} }: Record<string, any> = {}) => {
  const autoProcessing = directorSettings.autoProcessing || {};
  return {
    directorInstructions: directorSettings.directorInstructions ?? prompt ?? '',
    stylePreset: directorSettings.stylePreset || stylePreset || 'Cinematic',
    autoProcessing: {
      autoTransitions: autoProcessing.autoTransitions ?? options.autoTransitions ?? options.transitions ?? true,
      autoBgm: autoProcessing.autoBgm ?? options.autoBgm ?? options.music ?? true,
      autoCaptions: autoProcessing.autoCaptions ?? options.autoCaptions ?? options.captions ?? true,
      autoColorGrade: autoProcessing.autoColorGrade ?? options.autoColorGrade ?? options.colorGrade ?? true,
    },
  };
};

const getPresetFilters = (stylePreset = 'Cinematic') => {
  const preset = String(stylePreset).toLowerCase();
  if (preset.includes('moody')) {
    return { contrast: 18, saturation: -12, temperature: -18, vignette: 48, fade: 8, gradientTone: 'cool' };
  }
  if (preset.includes('vlog')) {
    return { brightness: 5, contrast: 8, saturation: 18, vibrance: 12, temperature: 6, vignette: 12, gradientTone: 'warm' };
  }
  if (preset.includes('documentary')) {
    return { contrast: 6, saturation: -3, temperature: 2, vignette: 18, grain: 6, gradientTone: 'soft' };
  }
  return { contrast: 12, saturation: -5, temperature: 10, vignette: 40, gradientTone: 'teal_orange' };
};

export const setupAiDirectorTable = async () => {
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS ai_director_jobs (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id TEXT,
        project_id TEXT,
        prompt TEXT NOT NULL,
        style_preset TEXT DEFAULT 'cinematic',
        status TEXT DEFAULT 'pending',
        input_timeline JSONB,
        output_timeline JSONB,
        options_json JSONB DEFAULT '{}'::jsonb,
        director_settings JSONB DEFAULT '{}'::jsonb,
        output_video_url TEXT,
        error_message TEXT,
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
      )
    `);
    await pool.query(`ALTER TABLE ai_director_jobs ADD COLUMN IF NOT EXISTS options_json JSONB DEFAULT '{}'::jsonb`);
    await pool.query(`ALTER TABLE ai_director_jobs ADD COLUMN IF NOT EXISTS director_settings JSONB DEFAULT '{}'::jsonb`);
    console.log('AI Director table ready.');
  } catch (error) {
    console.error('Error creating ai_director_jobs table:', error);
  }
};

setupAiDirectorTable();

export async function generateAiDirectorTimeline(req: any, res: any) {
  try {
    const { projectId, prompt, stylePreset, timeline, options = {}, directorSettings = {} } = req.body;
    const normalizedDirector = normalizeDirectorSettings({ prompt, stylePreset, options, directorSettings });
    const normalizedOptions = normalizedDirector.autoProcessing;

    if (!Array.isArray(timeline) || timeline.length === 0) {
      return res.status(400).json({ error: 'Add at least one timeline clip before running AI Director.' });
    }

    const jobId = randomUUID();

    await pool.query(
      `INSERT INTO ai_director_jobs (id, project_id, prompt, style_preset, status, input_timeline, options_json, director_settings, created_at)
       VALUES ($1, $2, $3, $4, 'processing', $5, $6, $7, NOW())`,
      [
        jobId,
        projectId || null,
        normalizedDirector.directorInstructions,
        normalizedDirector.stylePreset,
        JSON.stringify(timeline),
        JSON.stringify(normalizedOptions),
        JSON.stringify(normalizedDirector),
      ]
    );

    await new Promise((resolve) => setTimeout(resolve, 300));

    let outputTimeline = [...timeline];
    const totalDuration = Math.max(...outputTimeline.map((c) => (c.start || 0) + (c.duration || 0)), 5);

    if (normalizedOptions.autoColorGrade) {
      outputTimeline = outputTimeline.map((clip) => {
        if (clip.kind === 'video' || clip.kind === 'image') {
          return {
            ...clip,
            filters: {
              ...clip.filters,
              ...getPresetFilters(normalizedDirector.stylePreset),
            },
          };
        }
        return clip;
      });
    }

    if (normalizedOptions.autoTransitions) {
      outputTimeline = outputTimeline.map((clip) => {
        if (clip.kind === 'video' || clip.kind === 'image') {
          return { ...clip, transition: 'fade', transitionDuration: 1 };
        }
        return clip;
      });
    }

    if (normalizedOptions.autoBgm) {
      const existingMusic = outputTimeline.find((c) => c.kind === 'audio' && (c.trackId === 'audio' || c.trackId === 'song'));
      if (!existingMusic) {
        outputTimeline.push({
          id: `music_${jobId}`,
          kind: 'audio',
          trackId: 'audio',
          start: 0,
          duration: totalDuration,
          name: `AI BGM (${normalizedDirector.stylePreset})`,
          source: 'ai_director_tone',
          directorGenerated: true,
          volume: 0.18,
        });
      }
    }

    if (normalizedOptions.autoCaptions) {
      outputTimeline.push({
        id: `caption_${jobId}`,
        kind: 'text',
        trackId: 'text',
        start: 0,
        duration: totalDuration,
        name: 'Auto Generated Captions',
        text: normalizedDirector.directorInstructions ? `"${normalizedDirector.directorInstructions}"` : 'Cinematic scenes generated by AI Director.',
        animation: 'Caption Animation',
        fontSize: 36,
        color: '#ffffff',
        backgroundColor: 'rgba(0,0,0,0.5)',
        padding: 12,
        borderRadius: 8,
        x: 50,
        y: 612,
        width: 1180,
        height: 88,
        opacity: 1,
      });
    }

    await pool.query(
      `UPDATE ai_director_jobs SET status = 'completed', output_timeline = $1, director_settings = $2, updated_at = NOW() WHERE id = $3`,
      [JSON.stringify(outputTimeline), JSON.stringify(normalizedDirector), jobId]
    );

    const creditResult = await chargeCreditsForRequest(
      req,
      CREDIT_COSTS.video_editor_ai_director,
      'video_editor_ai_director'
    );

    return res.json({
      success: true,
      jobId,
      timeline: outputTimeline,
      directorSettings: normalizedDirector,
      ...creditResult,
    });
  } catch (error: any) {
    console.error('AI Director Error:', error);
    return res.status(error.status || 500).json({
      error: `Failed to run AI Director: ${error.message}`,
      creditsNeeded: error.creditsNeeded,
    });
  }
}

