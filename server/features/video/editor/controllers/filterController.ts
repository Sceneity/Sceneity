import pool from '../../../../config/db.js';
import { CREDIT_COSTS } from '../../../../config/pricing.js';
import { chargeCreditsForRequest } from './creditUtils.js';

const TABLE_NAME = 'video_clip_fx';

async function ensureTable() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS ${TABLE_NAME} (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      project_id VARCHAR(255) NOT NULL,
      clip_id VARCHAR(255) NOT NULL,
      fx_type VARCHAR(50) NOT NULL,
      intensity INTEGER DEFAULT 100,
      settings_json JSONB DEFAULT '{}'::jsonb,
      preset VARCHAR(80) DEFAULT 'custom',
      ai_prompt TEXT,
      created_at TIMESTAMP DEFAULT NOW() NOT NULL
    )
  `);

  await pool.query(`ALTER TABLE ${TABLE_NAME} ADD COLUMN IF NOT EXISTS preset VARCHAR(80) DEFAULT 'custom'`);
  await pool.query(`ALTER TABLE ${TABLE_NAME} ADD COLUMN IF NOT EXISTS ai_prompt TEXT`);
}

const PROMPT_GRADES = [
  {
    match: ['netflix', 'thriller', 'horror', 'dark', 'crime'],
    preset: 'netflix_thriller',
    label: 'Netflix Thriller',
    filters: { brightness: -10, contrast: 30, saturation: -12, vibrance: -8, temperature: -24, tint: -10, exposure: -8, highlights: -28, shadows: -34, sharpen: 10, vignette: 36, fade: 0, grain: 8, curve: 18, skinProtection: 70, gradientTone: 'cool' },
  },
  {
    match: ['hollywood', 'action', 'blockbuster'],
    preset: 'hollywood_action',
    label: 'Hollywood Action',
    filters: { brightness: -2, contrast: 34, saturation: 10, vibrance: 16, temperature: 8, tint: -6, exposure: 2, highlights: -16, shadows: -22, sharpen: 18, vignette: 18, fade: 0, grain: 4, curve: 20, skinProtection: 60, gradientTone: 'teal_orange' },
  },
  {
    match: ['romantic', 'sunset', 'wedding', 'warm'],
    preset: 'warm_romantic',
    label: 'Warm Romantic',
    filters: { brightness: 8, contrast: 4, saturation: 10, vibrance: 18, temperature: 34, tint: 8, exposure: 6, highlights: -12, shadows: 14, sharpen: 0, vignette: 8, fade: 4, grain: 0, curve: 6, skinProtection: 85, gradientTone: 'warm' },
  },
  {
    match: ['luxury', 'premium', 'gold', 'car commercial'],
    preset: 'luxury_gold',
    label: 'Luxury Gold',
    filters: { brightness: 0, contrast: 28, saturation: 4, vibrance: 8, temperature: 22, tint: 4, exposure: 0, highlights: -8, shadows: -24, sharpen: 14, vignette: 24, fade: 0, grain: 2, curve: 22, skinProtection: 75, gradientTone: 'gold' },
  },
  {
    match: ['anime', 'animation', 'ghibli'],
    preset: 'anime_movie',
    label: 'Anime Movie',
    filters: { brightness: 8, contrast: 16, saturation: 34, vibrance: 38, temperature: 4, tint: 6, exposure: 6, highlights: 4, shadows: 8, sharpen: 24, vignette: 0, fade: 0, grain: 0, curve: 10, skinProtection: 80, gradientTone: 'soft' },
  },
  {
    match: ['cyberpunk', 'night city', 'neon'],
    preset: 'cyberpunk_night',
    label: 'Cyberpunk Night',
    filters: { brightness: 0, contrast: 32, saturation: 28, vibrance: 34, temperature: -20, tint: 40, exposure: 0, highlights: 12, shadows: -22, sharpen: 18, vignette: 24, fade: 0, grain: 3, curve: 18, skinProtection: 55, gradientTone: 'neon' },
  },
];

function suggestGradeFromPrompt(prompt = '') {
  const normalized = String(prompt).toLowerCase();
  const match = PROMPT_GRADES.find((grade) => grade.match.some((token) => normalized.includes(token)));
  return match || {
    preset: 'cinematic_ai',
    label: 'Cinematic AI',
    filters: { brightness: -3, contrast: 22, saturation: 4, vibrance: 10, temperature: -6, tint: 2, exposure: 0, highlights: -16, shadows: -14, sharpen: 10, vignette: 18, fade: 0, grain: 3, curve: 12, skinProtection: 70, gradientTone: 'teal_orange' },
  };
}

export async function saveClipFilters(req: any, res: any) {
  try {
    const {
      projectId = 'local-draft',
      clipId,
      filters = {},
      preset = 'custom',
      colorGrade = {},
      aiPrompt = '',
    } = req.body;

    if (!clipId) {
      return res.status(400).json({ error: 'clipId is required' });
    }

    await ensureTable();

    const settings = {
      preset,
      filters,
      colorGrade,
      aiPrompt,
      lut: filters?.lut || '',
      updatedAt: new Date().toISOString(),
    };

    await pool.query(
      `DELETE FROM ${TABLE_NAME}
       WHERE project_id = $1 AND clip_id = $2 AND fx_type = 'color_filter'`,
      [projectId, clipId],
    );

    const result = await pool.query(
      `INSERT INTO ${TABLE_NAME} (project_id, clip_id, fx_type, intensity, settings_json, preset, ai_prompt)
       VALUES ($1, $2, 'color_filter', $3, $4, $5, $6)
       RETURNING *`,
      [projectId, clipId, 100, settings, preset, aiPrompt],
    );

    return res.status(201).json({
      success: true,
      filter: result.rows[0],
    });
  } catch (error: any) {
    console.error('Save clip filters error:', error);
    return res.status(500).json({ error: `Failed to save clip filters: ${error.message}` });
  }
}

export async function getClipFilters(req: any, res: any) {
  try {
    const { projectId = 'local-draft', clipId } = req.params;

    if (!clipId) {
      return res.status(400).json({ error: 'clipId is required' });
    }

    await ensureTable();

    const result = await pool.query(
      `SELECT *
       FROM ${TABLE_NAME}
       WHERE project_id = $1 AND clip_id = $2 AND fx_type = 'color_filter'
       ORDER BY created_at DESC
       LIMIT 1`,
      [projectId, clipId],
    );

    return res.json({
      success: true,
      filter: result.rows[0] || null,
    });
  } catch (error: any) {
    console.error('Get clip filters error:', error);
    return res.status(500).json({ error: `Failed to load clip filters: ${error.message}` });
  }
}

export async function suggestColorGrade(req: any, res: any) {
  try {
    const prompt = String(req.body.prompt || '').trim();
    if (!prompt) {
      return res.status(400).json({ error: 'Prompt is required' });
    }

    const suggestion = suggestGradeFromPrompt(prompt);
    const creditResult = await chargeCreditsForRequest(
      req,
      CREDIT_COSTS.video_editor_color_suggest,
      'video_editor_color_suggest'
    );

    return res.json({
      success: true,
      preset: suggestion.preset,
      label: suggestion.label,
      filters: suggestion.filters,
      colorGrade: {
        aiPrompt: prompt,
        sceneDetection: true,
        skinToneProtection: suggestion.filters.skinProtection || 70,
        matchClips: /match|consistent|same look|multiple clips/i.test(prompt),
      },
      ...creditResult,
    });
  } catch (error: any) {
    console.error('Suggest color grade error:', error);
    return res.status(error.status || 500).json({ error: `Failed to suggest color grade: ${error.message}`, creditsNeeded: error.creditsNeeded });
  }
}
