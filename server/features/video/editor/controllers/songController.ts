import path from 'path';
import fs from 'fs';
import { v4 as uuidv4 } from 'uuid';
import axios from 'axios';
import { extractMetadata } from '../services/metadataService.js';
import { mediaDir } from '../services/paths.js';
import { CREDIT_COSTS } from '../../../../config/pricing.js';
import { chargeCreditsForRequest } from './creditUtils.js';

const delay = (ms: any) => new Promise(res => setTimeout(res, ms));

export async function generateSong(req: any, res: any) {
  try {
    const { prompt, duration } = req.body;
    
    if (!prompt || typeof prompt !== 'string') {
      return res.status(400).json({ error: 'Prompt is required for song generation.' });
    }

    const apiToken = process.env.REPLICATE_API_TOKEN;
    if (!apiToken) {
      return res.status(500).json({ error: 'REPLICATE_API_TOKEN is not configured on the server.' });
    }

    fs.mkdirSync(mediaDir, { recursive: true });

    // 1. Trigger Replicate prediction using MusicGen
    // Using a known MusicGen version: b05b1dff1d8c29627c2fdc5d1443a6d4ee29fc3951f28b70f0322cde15dff7ec
    const startResponse = await axios.post(
      'https://api.replicate.com/v1/predictions',
      {
        version: 'b05b1dff1d8c29627c2fdc5d1443a6d4ee29fc3951f28b70f0322cde15dff7ec',
        input: {
          prompt,
          duration: Number(duration) || 8,
          model_version: 'stereo-melody-large',
          output_format: 'mp3'
        }
      },
      {
        headers: {
          'Authorization': `Bearer ${apiToken}`,
          'Content-Type': 'application/json'
        }
      }
    );

    const getUrl = startResponse.data.urls.get;

    // 2. Poll until completion
    let outputUrl = null;
    let attempts = 0;
    while (attempts < 60) { // Timeout after ~3 mins
      await delay(3000);
      const pollResponse = await axios.get(getUrl, {
        headers: {
          'Authorization': `Bearer ${apiToken}`
        }
      });
      const status = pollResponse.data.status;
      if (status === 'succeeded') {
        outputUrl = pollResponse.data.output;
        break;
      } else if (status === 'failed' || status === 'canceled') {
        throw new Error('Music generation failed or was canceled on Replicate.');
      }
      attempts++;
    }

    if (!outputUrl) {
      throw new Error('Music generation timed out.');
    }

    // 3. Download the file from the output URL
    const audioResponse = await axios.get(outputUrl, {
      responseType: 'stream',
      timeout: 120000,
    });

    const safeOriginalName = `AI-Song-${prompt.slice(0, 20).replace(/[\\/:*?"<>|]/g, '')}.mp3`;
    const filename = `${Date.now()}-${Math.round(Math.random() * 1e9)}.mp3`;
    const outputPath = path.join(mediaDir, filename);

    await new Promise<void>((resolve, reject) => {
      const writer = fs.createWriteStream(outputPath);
      audioResponse.data.pipe(writer);
      writer.on('finish', resolve);
      writer.on('error', reject);
      audioResponse.data.on('error', reject);
    });

    const metadata = await extractMetadata(outputPath);
    const relativeUrl = `/uploads/video-editor/media/${filename}`;
    const stats = fs.statSync(outputPath);

    const creditResult = await chargeCreditsForRequest(
      req,
      CREDIT_COSTS.video_editor_song,
      'video_editor_song'
    );

    res.status(201).json({
      success: true,
      media: {
        id: uuidv4(),
        name: filename,
        originalName: safeOriginalName,
        mime: 'audio/mpeg',
        kind: 'audio',
        size: stats.size,
        url: relativeUrl,
        serverUrl: relativeUrl,
        metadata,
        createdAt: new Date().toISOString(),
      },
      ...creditResult,
    });
  } catch (err: any) {
    console.error('AI Song generation error:', err.response?.data || err.message);
    res.status(err.status || 500).json({ error: 'Failed to generate song: ' + (err.response?.data?.detail || err.message), creditsNeeded: err.creditsNeeded });
  }
}
