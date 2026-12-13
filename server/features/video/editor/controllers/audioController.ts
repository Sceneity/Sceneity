import path from 'path';
import fs from 'fs';
import ffmpeg from 'fluent-ffmpeg';
import { v4 as uuidv4 } from 'uuid';
import { mediaDir, uploadUrlToPath } from '../services/paths.js';
import { extractMetadata } from '../services/metadataService.js';
import { CREDIT_COSTS } from '../../../../config/pricing.js';
import { chargeCreditsForRequest } from './creditUtils.js';

export async function processAudio(req: any, res: any) {
  try {
    const { audioUrl, effects } = req.body;

    if (!audioUrl || !effects) {
      return res.status(400).json({ error: 'Audio URL and effects are required.' });
    }

    const inputPath = uploadUrlToPath(audioUrl);
    
    if (!fs.existsSync(inputPath)) {
      return res.status(404).json({ error: 'Source audio file not found on server.' });
    }

    fs.mkdirSync(mediaDir, { recursive: true });

    const filename = `processed-audio-${Date.now()}-${uuidv4().slice(0, 6)}.mp3`;
    const outputPath = path.join(mediaDir, filename);

    const command = ffmpeg(inputPath);
    let audioFilters: any[] = [];

    // Volume
    if (effects.volume !== undefined && effects.volume !== 1) {
      audioFilters.push(`volume=${effects.volume}`);
    }

    // Fades
    if (effects.fade_in > 0) {
      audioFilters.push(`afade=t=in:ss=0:d=${effects.fade_in}`);
    }
    
    if (effects.fade_out > 0 && effects.duration) {
      const outStart = Math.max(0, effects.duration - effects.fade_out);
      audioFilters.push(`afade=t=out:st=${outStart}:d=${effects.fade_out}`);
    }

    // Enhancements
    if (effects.noise_reduction) {
      audioFilters.push('afftdn=nf=-25'); // Noise reduction
    }

    if (effects.voice_enhance) {
      // Basic voice EQ boost
      audioFilters.push('equalizer=f=3000:width_type=h:width=2000:g=3');
    }

    if (effects.normalize_vol) {
      audioFilters.push('loudnorm=I=-16:TP=-1.5:LRA=11');
    }

    if (effects.remove_silence) {
      audioFilters.push('silenceremove=stop_periods=-1:stop_duration=1:stop_threshold=-50dB');
    }

    // EQ
    if (effects.eq) {
      if (effects.eq.bass !== 0) {
        audioFilters.push(`equalizer=f=100:width_type=h:width=100:g=${effects.eq.bass}`);
      }
      if (effects.eq.mid !== 0) {
        audioFilters.push(`equalizer=f=1000:width_type=h:width=1000:g=${effects.eq.mid}`);
      }
      if (effects.eq.treble !== 0) {
        audioFilters.push(`equalizer=f=8000:width_type=h:width=2000:g=${effects.eq.treble}`);
      }
    }

    // Compressor
    if (effects.compressor && effects.compressor.enabled) {
      const c = effects.compressor;
      audioFilters.push(`acompressor=threshold=${c.threshold}dB:ratio=${c.ratio}:attack=${c.attack}:release=${c.release}`);
    }

    if (audioFilters.length > 0) {
      command.audioFilters(audioFilters);
    }

    await new Promise((resolve, reject) => {
      command
        .outputOptions('-c:a', 'libmp3lame')
        .outputOptions('-b:a', '192k')
        .on('end', resolve)
        .on('error', (err: any) => reject(new Error('FFmpeg error: ' + err.message)))
        .save(outputPath);
    });

    const relativeUrl = `/uploads/video-editor/media/${filename}`;
    const creditResult = await chargeCreditsForRequest(
      req,
      CREDIT_COSTS.video_editor_audio_process,
      'video_editor_audio_process'
    );

    res.status(200).json({
      success: true,
      url: relativeUrl,
      ...creditResult
    });

  } catch (error: any) {
    console.error('Audio Process Error:', error);
    res.status(error.status || 500).json({ error: 'Failed to process audio: ' + error.message, creditsNeeded: error.creditsNeeded });
  }
}
