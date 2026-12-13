import { generateElevenLabsSoundEffect } from '../services/soundEffectService.js';
import { CREDIT_COSTS } from '../../../../config/pricing.js';
import { chargeCreditsForRequest } from './creditUtils.js';

async function readProviderError(err: any) {
  const data = err.response?.data;
  if (!data || typeof data.on !== 'function') return null;

  return new Promise((resolve) => {
    let errorData = '';
    data.on('data', (chunk: any) => {
      errorData += chunk;
    });
    data.on('end', () => {
      try {
        const parsed = JSON.parse(errorData);
        resolve(parsed.detail?.message || parsed.detail || errorData);
      } catch (_error) {
        resolve(errorData);
      }
    });
    data.on('error', () => resolve(null));
  });
}

export async function generateSoundEffect(req: any, res: any) {
  try {
    const { prompt, duration, projectId } = req.body;

    if (!prompt || typeof prompt !== 'string') {
      return res.status(400).json({ error: 'Prompt is required for sound effect generation.' });
    }

    const media = await generateElevenLabsSoundEffect({
      prompt: prompt.trim(),
      duration,
      projectId,
    });

    const creditResult = await chargeCreditsForRequest(
      req,
      CREDIT_COSTS.video_editor_sound_effect,
      'video_editor_sound_effect'
    );

    return res.status(201).json({
      success: true,
      media,
      ...creditResult,
    });
  } catch (err: any) {
    const providerError = await readProviderError(err);
    const message = providerError || err.response?.data?.detail?.message || err.message;

    console.error('ElevenLabs sound effect error:', message);
    return res.status(err.status || 500).json({ error: 'Failed to generate sound effect: ' + message, creditsNeeded: err.creditsNeeded });
  }
}
