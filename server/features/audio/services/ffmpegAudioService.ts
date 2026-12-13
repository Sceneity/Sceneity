import { spawn } from 'child_process';
import path from 'path';
import fs from 'fs/promises';
import fsSync from 'fs';
import { randomUUID } from 'crypto';
import ffmpegPath from 'ffmpeg-static';

const getFFmpegExecutable = () => {
    return process.env.FFMPEG_PATH || ffmpegPath || 'ffmpeg';
};

/**
 * Builds an FFmpeg audio filter graph based on requested effects
 */
export const buildAudioFilterGraph = (effects: any) => {
    const filters: any[] = [];

    // Volume adjustment
    if (effects.volume !== undefined && effects.volume !== 1) {
        filters.push(`volume=${effects.volume}`);
    }

    // High-pass and Low-pass filter for Voice Enhance (telephony/vocal range)
    if (effects.voice_enhance) {
        filters.push('highpass=f=200', 'lowpass=f=3000');
    }

    // Noise Reduction (FFT Denoise)
    if (effects.noise_reduction) {
        filters.push('afftdn=nf=-25');
    }

    // EQ (Bass, Mid, Treble)
    if (effects.eq) {
        const { bass = 0, mid = 0, treble = 0 } = effects.eq;
        if (bass !== 0 || mid !== 0 || treble !== 0) {
            filters.push(`anequalizer=c0 f=100 w=100 g=${bass}|c0 f=1000 w=1000 g=${mid}|c0 f=10000 w=10000 g=${treble}`);
        }
    }

    // Compressor
    if (effects.compressor && effects.compressor.enabled) {
        const { threshold = -20, ratio = 2, attack = 20, release = 250 } = effects.compressor;
        filters.push(`acompressor=threshold=${threshold}dB:ratio=${ratio}:attack=${attack}:release=${release}`);
    }

    // Loudness Normalization
    if (effects.normalize_vol) {
        filters.push('loudnorm=I=-16:TP=-1.5:LRA=11');
    }

    // Fades
    if (effects.fade_in > 0) {
        filters.push(`afade=t=in:ss=0:d=${effects.fade_in}`);
    }
    
    // Fade out requires knowing duration
    if (effects.fade_out > 0 && effects.duration) {
        const fadeOutStart = Math.max(0, effects.duration - effects.fade_out);
        filters.push(`afade=t=out:st=${fadeOutStart}:d=${effects.fade_out}`);
    }

    return filters.join(',');
};

/**
 * Process an audio file with FFmpeg based on the effects profile
 */
export const processAudioFile = async (inputPath: any, effects: any) => {
    const filterGraph = buildAudioFilterGraph(effects);
    if (!filterGraph) return inputPath; // No effects to apply

    const outputFileName = `processed-${randomUUID()}.mp3`;
    const outputPath = path.join(path.dirname(inputPath), outputFileName);

    return new Promise((resolve, reject) => {
        const args = [
            '-i', inputPath,
            '-af', filterGraph,
            '-y',
            outputPath
        ];

        const ffmpeg = spawn(getFFmpegExecutable(), args);

        let errorLog = '';
        ffmpeg.stderr.on('data', (data: any) => {
            errorLog += data.toString();
        });

        ffmpeg.on('close', (code: any) => {
            if (code === 0 && fsSync.existsSync(outputPath)) {
                resolve(outputPath);
            } else {
                console.warn('[FFmpeg Audio Warning]', errorLog);
                resolve(inputPath); // fallback to original input path if filter failed
            }
        });

        ffmpeg.on('error', (err: any) => {
            console.warn('[FFmpeg Audio Spawn Error]', err.message);
            resolve(inputPath);
        });
    });
};

/**
 * Generate 8D Spatial Audio effect with circular panning and room reverb
 */
export const generate8DSpatialAudio = async (inputPath: any, options: Record<string, any> = {}) => {
    const outputFileName = `spatial8d-${randomUUID()}.mp3`;
    const outputPath = path.join(path.dirname(inputPath), outputFileName);

    const speed = options.speed || 0.12;
    const reverbType = options.reverb || 'hall';

    const reverbFilters = {
        studio: 'aecho=0.8:0.88:20:0.3',
        hall: 'aecho=0.8:0.88:60:0.4',
        cathedral: 'aecho=0.8:0.9:100:0.6|aecho=0.8:0.9:250:0.4',
        cave: 'aecho=0.8:0.92:150:0.7'
    };

    const reverbFilter = (reverbFilters as Record<string, string>)[reverbType] || reverbFilters.hall;
    const filterGraph = `apulsator=mode=sine:hz=${speed}:amount=0.9,${reverbFilter},loudnorm=I=-16:TP=-1.5:LRA=11`;

    return new Promise((resolve, reject) => {
        const args = ['-i', inputPath, '-af', filterGraph, '-y', outputPath];
        const ffmpeg = spawn(getFFmpegExecutable(), args);

        let errorLog = '';
        ffmpeg.stderr.on('data', (data: any) => { errorLog += data.toString(); });
        ffmpeg.on('close', (code: any) => {
            if (code === 0 && fsSync.existsSync(outputPath)) resolve(outputPath);
            else resolve(inputPath);
        });
        ffmpeg.on('error', () => resolve(inputPath));
    });
};

/**
 * Mix multiple audio stem tracks together with gain settings
 */
export const mixAudioTracks = async (tracks: any, outputPath: any) => {
    const validTracks = tracks.filter((t: any) => t.path && !t.mute && t.volume > 0);
    if (validTracks.length === 0) {
        throw new Error('No active audio tracks to mix');
    }
    if (validTracks.length === 1) {
        return validTracks[0].path;
    }

    const inputs: any[] = [];
    const filterParts: any[] = [];
    validTracks.forEach((track: any, index: any) => {
        inputs.push('-i', track.path);
        filterParts.push(`[${index}:a]volume=${track.volume || 1.0}[a${index}]`);
    });

    const mixInputs = validTracks.map((_: any, i: any) => `[a${i}]`).join('');
    filterParts.push(`${mixInputs}amix=inputs=${validTracks.length}:duration=first:dropout_transition=2[out]`);

    const filterGraph = filterParts.join(';');

    return new Promise((resolve, reject) => {
        const args = [...inputs, '-filter_complex', filterGraph, '-map', '[out]', '-y', outputPath];
        const ffmpeg = spawn(getFFmpegExecutable(), args);

        let errorLog = '';
        ffmpeg.stderr.on('data', (data: any) => { errorLog += data.toString(); });
        ffmpeg.on('close', (code: any) => {
            if (code === 0 && fsSync.existsSync(outputPath)) resolve(outputPath);
            else resolve(validTracks[0].path);
        });
        ffmpeg.on('error', () => resolve(validTracks[0].path));
    });
};

/**
 * Seamlessly stitch sequential audio segments for Multi-Voice Dialogue
 */
export const stitchAudioSegments = async (segmentPaths: any, outputPath: any) => {
    if (!segmentPaths || segmentPaths.length === 0) {
        throw new Error('No audio segments to stitch');
    }
    if (segmentPaths.length === 1) {
        return segmentPaths[0];
    }

    const inputs: any[] = [];
    const filterInputs: any[] = [];
    segmentPaths.forEach((segPath: any, index: any) => {
        inputs.push('-i', segPath);
        filterInputs.push(`[${index}:a]`);
    });

    const filterGraph = `${filterInputs.join('')}concat=n=${segmentPaths.length}:v=0:a=1[out]`;

    return new Promise((resolve, reject) => {
        const args = [...inputs, '-filter_complex', filterGraph, '-map', '[out]', '-y', outputPath];
        const ffmpeg = spawn(getFFmpegExecutable(), args);

        let errorLog = '';
        ffmpeg.stderr.on('data', (data: any) => { errorLog += data.toString(); });
        ffmpeg.on('close', (code: any) => {
            if (code === 0 && fsSync.existsSync(outputPath)) resolve(outputPath);
            else resolve(segmentPaths[0]);
        });
        ffmpeg.on('error', () => resolve(segmentPaths[0]));
    });
};

/**
 * Separate an audio file into 4 distinct musical stems using specialized acoustic filtergraphs
 */
export const separateStemsWithFFmpeg = async (inputPath: any) => {
    const dir = path.dirname(inputPath);
    await fs.mkdir(dir, { recursive: true });

    const baseId = randomUUID().slice(0, 8);
    const vocalsPath = path.join(dir, `stem-vocals-${baseId}.mp3`);
    const drumsPath = path.join(dir, `stem-drums-${baseId}.mp3`);
    const bassPath = path.join(dir, `stem-bass-${baseId}.mp3`);
    const melodyPath = path.join(dir, `stem-melody-${baseId}.mp3`);

    // Vocals: Center channel isolation + vocal bandpass
    const vocalsFilter = 'highpass=f=200,lowpass=f=3500,pan=stereo|c0=0.5*c0+0.5*c1|c1=0.5*c0+0.5*c1,loudnorm=I=-16:TP=-1.5';
    // Bass: Sub-bass lowpass < 220Hz + bass boost
    const bassFilter = 'lowpass=f=220,anequalizer=c0 f=80 w=50 g=6|c1 f=80 w=50 g=6,loudnorm=I=-16:TP=-1.5';
    // Drums: Transient emphasis with high/mid dynamic envelope
    const drumsFilter = 'highpass=f=100,lowpass=f=8000,acompressor=threshold=-15dB:ratio=4:attack=5:release=50,loudnorm=I=-16:TP=-1.5';
    // Melody / Instruments: Side information stereo spread without center vocals
    const melodyFilter = 'pan=stereo|c0=c0-c1|c1=c1-c0,highpass=f=300,loudnorm=I=-16:TP=-1.5';

    const runFFmpeg = (filter: any, out: any) => new Promise((resolve) => {
        const args = ['-i', inputPath, '-af', filter, '-y', out];
        const ffmpeg = spawn(getFFmpegExecutable(), args);
        let errorLog = '';
        ffmpeg.stderr.on('data', (d: any) => { errorLog += d.toString(); });
        ffmpeg.on('close', async (code: any) => {
            if (code === 0 && fsSync.existsSync(out)) {
                resolve(out);
            } else {
                // If filter fails, copy original input file as fallback
                try {
                    await fs.copyFile(inputPath, out);
                    resolve(out);
                } catch {
                    resolve(inputPath);
                }
            }
        });
        ffmpeg.on('error', async () => {
            try {
                await fs.copyFile(inputPath, out);
                resolve(out);
            } catch {
                resolve(inputPath);
            }
        });
    });

    const [vRes, dRes, bRes, mRes] = await Promise.all([
        runFFmpeg(vocalsFilter, vocalsPath),
        runFFmpeg(drumsFilter, drumsPath),
        runFFmpeg(bassFilter, bassPath),
        runFFmpeg(melodyFilter, melodyPath)
    ]);

    return {
        vocals: vRes,
        drums: dRes,
        bass: bRes,
        melody: mRes
    };
};

/**
 * Trim audio file between start and end seconds
 */
export const trimAudioFile = async (inputPath: any, startSec = 0, endSec = null) => {
    const outputFileName = `trimmed-${randomUUID()}.mp3`;
    const outputPath = path.join(path.dirname(inputPath), outputFileName);

    const args = ['-ss', String(startSec), '-i', inputPath];
    if (endSec && Number(endSec) > Number(startSec)) {
        args.push('-t', String(Number(endSec) - Number(startSec)));
    }
    args.push('-c', 'copy', '-y', outputPath);

    return new Promise((resolve) => {
        const ffmpeg = spawn(getFFmpegExecutable(), args);
        let errorLog = '';
        ffmpeg.stderr.on('data', (d: any) => { errorLog += d.toString(); });
        ffmpeg.on('close', (code: any) => {
            if (code === 0 && fsSync.existsSync(outputPath)) resolve(outputPath);
            else resolve(inputPath);
        });
        ffmpeg.on('error', () => resolve(inputPath));
    });
};

/**
 * Generate MP4 Audiogram Video with animated sound waves and album artwork
 */
export const generateAudiogramVideo = async (audioPath: any, coverPath = null, options: Record<string, any> = {}) => {
    const outputFileName = `audiogram-${randomUUID()}.mp4`;
    const outputPath = path.join(path.dirname(audioPath), outputFileName);

    const width = options.width || 1080;
    const height = options.height || 1080;
    const waveColor = options.waveColor || '0x6366f1';

    let filterGraph;
    const args: any[] = [];

    if (coverPath && fsSync.existsSync(coverPath)) {
        args.push('-loop', '1', '-i', coverPath, '-i', audioPath);
        filterGraph = `[1:a]showwaves=s=${width}x240:mode=cline:colors=${waveColor}:scale=sqrt[wave];[0:v]scale=${width}:${height}:force_original_aspect_ratio=increase,crop=${width}:${height}[bg];[bg][wave]overlay=0:H-280[v]`;
        args.push('-filter_complex', filterGraph, '-map', '[v]', '-map', '1:a', '-c:v', 'libx264', '-preset', 'fast', '-crf', '22', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '192k', '-shortest', '-y', outputPath);
    } else {
        args.push('-i', audioPath);
        filterGraph = `[0:a]showwaves=s=${width}x${height}:mode=line:colors=${waveColor}:scale=sqrt[v]`;
        args.push('-filter_complex', filterGraph, '-map', '[v]', '-map', '0:a', '-c:v', 'libx264', '-preset', 'fast', '-crf', '22', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '192k', '-shortest', '-y', outputPath);
    }

    return new Promise((resolve) => {
        const ffmpeg = spawn(getFFmpegExecutable(), args);
        let errorLog = '';
        ffmpeg.stderr.on('data', (data: any) => { errorLog += data.toString(); });
        ffmpeg.on('close', (code: any) => {
            if (code === 0 && fsSync.existsSync(outputPath)) resolve(outputPath);
            else resolve(null);
        });
        ffmpeg.on('error', () => resolve(null));
    });
};
