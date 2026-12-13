import path from 'path';
import fs from 'fs';
import { v4 as uuidv4 } from 'uuid';
import axios from 'axios';
import { extractMetadata } from '../services/metadataService.js';
import { mediaDir } from '../services/paths.js';
import pool from '../../../../config/db.js';
import { CREDIT_COSTS } from '../../../../config/pricing.js';
import { chargeCreditsForRequest } from './creditUtils.js';

const SCRIPT_LIMIT = 500;
const DEFAULT_VOICE_ID = '21m00Tcm4TlvDq8ikWAM';

export const VOICEOVER_VOICES = [
  { id: DEFAULT_VOICE_ID, name: 'Rachel', accent: 'American', gender: 'Female', label: 'Rachel (American, Female)' },
  { id: '29vD33N1CtxCmqQRPOHJ', name: 'Drew', accent: 'American', gender: 'Male', label: 'Drew (American, Male)' },
  { id: '2EiwWnXFnvU5JabPnv8n', name: 'Clyde', accent: 'American', gender: 'Male', label: 'Clyde (American, Male)' },
  { id: 'AZnzlk1XvdvUeBnXmlld', name: 'Domi', accent: 'American', gender: 'Female', label: 'Domi (American, Female)' },
  { id: 'CYw3kZ02Hs0563khs1Fj', name: 'Dave', accent: 'British', gender: 'Male', label: 'Dave (British, Male)' },
  { id: 'EXAVITQu4vr4xnSDxMaL', name: 'Bella', accent: 'American', gender: 'Female', label: 'Bella (American, Female)' },
  { id: 'ErXwobaYiN019PkySvjV', name: 'Antoni', accent: 'American', gender: 'Male', label: 'Antoni (American, Male)' },
  { id: 'MF3mGyEYCl7XYWbV9V6O', name: 'Elli', accent: 'American', gender: 'Female', label: 'Elli (American, Female)' },
  { id: 'TxGEqnHWrfWFTfGW9XjX', name: 'Josh', accent: 'American', gender: 'Male', label: 'Josh (American, Male)' },
  { id: 'pNInz6obpgDQGcFmaJgB', name: 'Adam', accent: 'American', gender: 'Male', label: 'Adam (American, Male)' },
];

const VOICE_BY_ID = new Map(VOICEOVER_VOICES.map((voice) => [voice.id, voice]));

const clampVoiceSetting = (value: any, fallback: any) => {
  const next = Number(value);
  if (!Number.isFinite(next)) return fallback;
  return Math.max(0, Math.min(1, next));
};

const createSafeOriginalName = (text: any, voice: any) => {
  const snippet = text.slice(0, 28).replace(/[\\/:*?"<>|]/g, '').trim() || 'Voiceover';
  return `AI-Voiceover-${voice.name}-${snippet}.mp3`;
};

export function getVoiceoverVoices(_req: any, res: any) {
  return res.json({ success: true, voices: VOICEOVER_VOICES, maxScriptLength: SCRIPT_LIMIT });
}

export async function generateVoiceover(req: any, res: any) {
  try {
    const { text, voiceId, projectId, stability, similarityBoost } = req.body;
    const script = typeof text === 'string' ? text.trim() : '';

    if (!script) {
      return res.status(400).json({ error: 'Script is required for voiceover generation.' });
    }

    if (script.length > SCRIPT_LIMIT) {
      return res.status(400).json({ error: `Script must be ${SCRIPT_LIMIT} characters or less.` });
    }

    const targetVoiceId = voiceId || DEFAULT_VOICE_ID;
    const selectedVoice = VOICE_BY_ID.get(targetVoiceId);

    if (!selectedVoice) {
      return res.status(400).json({ error: 'Selected voice is not supported.' });
    }

    const apiKey = process.env.ELEVENLABS_API_KEY;
    if (!apiKey) {
      return res.status(500).json({ error: 'ELEVENLABS_API_KEY is not configured on the server.' });
    }

    fs.mkdirSync(mediaDir, { recursive: true });

    const response = await axios.post(
      `https://api.elevenlabs.io/v1/text-to-speech/${targetVoiceId}`,
      {
        text: script,
        model_id: 'eleven_monolingual_v1',
        voice_settings: {
          stability: clampVoiceSetting(stability, 0.5),
          similarity_boost: clampVoiceSetting(similarityBoost, 0.75),
        },
      },
      {
        headers: {
          Accept: 'audio/mpeg',
          'xi-api-key': apiKey,
          'Content-Type': 'application/json',
        },
        params: {
          output_format: 'mp3_44100_128',
        },
        responseType: 'stream',
        timeout: 120000,
      }
    );

    const filename = `${Date.now()}-${Math.round(Math.random() * 1e9)}.mp3`;
    const outputPath = path.join(mediaDir, filename);

    await new Promise<void>((resolve, reject) => {
      const writer = fs.createWriteStream(outputPath);
      response.data.pipe(writer);
      writer.on('finish', resolve);
      writer.on('error', reject);
      response.data.on('error', reject);
    });

    const metadata = await extractMetadata(outputPath);
    const relativeUrl = `/uploads/video-editor/media/${filename}`;
    const stats = fs.statSync(outputPath);

    const assetData = {
      id: uuidv4(),
      name: filename,
      originalName: createSafeOriginalName(script, selectedVoice),
      mime: 'audio/mpeg',
      kind: 'audio',
      size: stats.size,
      url: relativeUrl,
      serverUrl: relativeUrl,
      metadata,
      createdAt: new Date().toISOString(),
      voiceId: targetVoiceId,
      voiceName: selectedVoice.name,
      voiceLabel: selectedVoice.label,
      text: script,
    };

    const query = `
      INSERT INTO video_editor_assets (id, project_id, type, url, asset_data, created_at)
      VALUES ($1, $2, $3, $4, $5, NOW())
      RETURNING *;
    `;
    const pid = projectId || 'local-draft';
    const values = [assetData.id, pid, 'generated_audio', relativeUrl, assetData];

    const result = await pool.query(query, values);
    const savedAsset = result.rows[0];

    const creditResult = await chargeCreditsForRequest(
      req,
      CREDIT_COSTS.video_editor_voiceover,
      'video_editor_voiceover'
    );

    return res.status(201).json({
      success: true,
      media: {
        ...savedAsset.asset_data,
        id: savedAsset.id,
        dbId: savedAsset.id,
      },
      ...creditResult,
    });
  } catch (err: any) {
    console.error('ElevenLabs generation error:', err.response?.data || err.message);
    return res.status(err.status || 500).json({
      error: 'Failed to generate voiceover: ' + (err.response?.data?.detail?.message || err.message),
      creditsNeeded: err.creditsNeeded,
    });
  }
}
