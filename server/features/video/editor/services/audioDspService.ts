import ffmpeg from 'fluent-ffmpeg';
import ffmpegInstaller from '@ffmpeg-installer/ffmpeg';
import path from 'path';
import fs from 'fs';
import { v4 as uuidv4 } from 'uuid';
import { mediaDir } from './paths.js';

ffmpeg.setFfmpegPath(ffmpegInstaller.path);

/**
 * Builds FFmpeg audio filter chain from effect parameters
 */
export function buildAudioFilterChain(effects: Record<string, any> = {}) {
    const filters: any[] = [];

    // Volume adjustment (0.0 to 3.0, default 1.0)
    if (typeof effects.volume === 'number' && effects.volume !== 1.0) {
        const clampedVol = Math.max(0, Math.min(4, effects.volume));
        filters.push(`volume=${clampedVol}`);
    }

    // Equalizer: Bass (gain in dB, -12 to +12)
    if (typeof effects.bass === 'number' && effects.bass !== 0) {
        const clampedBass = Math.max(-15, Math.min(15, effects.bass));
        filters.push(`equalizer=f=100:t=q:w=1:g=${clampedBass}`);
    }

    // Equalizer: Treble (gain in dB, -12 to +12)
    if (typeof effects.treble === 'number' && effects.treble !== 0) {
        const clampedTreble = Math.max(-15, Math.min(15, effects.treble));
        filters.push(`equalizer=f=8000:t=q:w=1:g=${clampedTreble}`);
    }

    // Equalizer: Vocal Clarity (midrange boost around 2.5kHz)
    if (effects.vocalClarity) {
        filters.push(`equalizer=f=2500:t=q:w=1.5:g=4`);
    }

    // Reverb / Echo
    if (effects.reverb) {
        // Preset reverbs: 'room', 'hall', 'cathedral'
        if (effects.reverb === 'hall') {
            filters.push('aecho=0.8:0.9:1000:0.3');
        } else if (effects.reverb === 'cathedral') {
            filters.push('aecho=0.8:0.88:60|120:0.4|0.28');
        } else {
            // Standard studio room
            filters.push('aecho=0.8:0.88:60:0.4');
        }
    }

    // Dynamic Compression
    if (effects.compressor) {
        filters.push('acompressor=threshold=-20dB:ratio=4:attack=5:release=50');
    }

    // Tempo / Speed without pitch change
    if (typeof effects.tempo === 'number' && effects.tempo !== 1.0) {
        const clampedTempo = Math.max(0.5, Math.min(2.0, effects.tempo));
        filters.push(`atempo=${clampedTempo}`);
    }

    // EBU R128 Audio Normalization
    if (effects.normalize) {
        filters.push('loudnorm=I=-16:TP=-1.5:LRA=11');
    }

    return filters.join(',');
}

/**
 * Apply DSP audio effects to an input audio file
 */
export async function applyAudioDsp(inputPath: any, effects: Record<string, any> = {}, outputPath = null) {
    if (!fs.existsSync(inputPath)) {
        throw new Error(`Input audio file not found: ${inputPath}`);
    }

    fs.mkdirSync(mediaDir, { recursive: true });
    const finalOutputPath = outputPath || path.join(mediaDir, `dsp-${Date.now()}-${uuidv4().slice(0, 8)}.mp3`);

    const filterString = buildAudioFilterChain(effects);

    return new Promise((resolve, reject) => {
        let command = ffmpeg(inputPath);

        if (filterString) {
            command = command.audioFilters(filterString);
        }

        command
            .output(finalOutputPath)
            .audioCodec('libmp3lame')
            .audioBitrate('192k')
            .on('end', () => {
                resolve(finalOutputPath);
            })
            .on('error', (err: any) => {
                reject(err);
            })
            .run();
    });
}
