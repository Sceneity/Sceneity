import ffmpeg from 'fluent-ffmpeg';
import ffmpegStatic from 'ffmpeg-static';
import path from 'path';
import fs from 'fs';

// Set ffmpeg path
if (ffmpegStatic) ffmpeg.setFfmpegPath(ffmpegStatic);

// Note: we assume ffprobe is available in PATH or fluent-ffmpeg can find it.
// If ffprobe is not found, getMetadata will fail and we can fallback gracefully.

/**
 * Get media metadata using ffprobe
 */
export const getMetadata = (filePath: any) => {
    return new Promise((resolve, reject) => {
        ffmpeg.ffprobe(filePath, (err: any, metadata: any) => {
            if (err) {
                console.warn('ffprobe warning (might not be installed):', err.message);
                return resolve({}); // Fallback if ffprobe fails
            }
            resolve(metadata);
        });
    });
};

/**
 * Generate a thumbnail from a video
 */
export const generateThumbnail = (filePath: any, outputDir: any, filename: any) => {
    return new Promise((resolve, reject) => {
        const thumbnailName = `thumb-${filename}.jpg`;
        const outputPath = path.join(outputDir, thumbnailName);
        
        ffmpeg(filePath)
            .screenshots({
                count: 1,
                folder: outputDir,
                filename: thumbnailName,
                size: '320x?',
                timestamps: ['50%']
            })
            .on('end', () => resolve(thumbnailName))
            .on('error', (err: any) => {
                console.error('Thumbnail error:', err);
                resolve(null);
            });
    });
};

/**
 * Generate a compressed preview video
 */
export const generatePreview = (filePath: any, outputDir: any, filename: any) => {
    return new Promise((resolve, reject) => {
        const previewName = `preview-${filename}.mp4`;
        const outputPath = path.join(outputDir, previewName);
        
        ffmpeg(filePath)
            .outputOptions([
                '-vf scale=w=640:h=360:force_original_aspect_ratio=decrease',
                '-c:v libx264',
                '-preset fast',
                '-crf 28',
                '-c:a aac',
                '-b:a 128k',
                '-movflags +faststart'
            ])
            .save(outputPath)
            .on('end', () => resolve(previewName))
            .on('error', (err: any) => {
                console.error('Preview error:', err);
                resolve(null);
            });
    });
};

/**
 * Generate a waveform image from audio or video
 */
export const generateWaveform = (filePath: any, outputDir: any, filename: any) => {
    return new Promise((resolve, reject) => {
        const waveformName = `waveform-${filename}.png`;
        const outputPath = path.join(outputDir, waveformName);
        
        ffmpeg(filePath)
            .complexFilter([
                'showwavespic=s=640x120:colors=#3b82f6'
            ])
            .frames(1)
            .save(outputPath)
            .on('end', () => resolve(waveformName))
            .on('error', (err: any) => {
                console.error('Waveform error:', err);
                resolve(null);
            });
    });
};

/**
 * Main processing function
 */
export const processMedia = async (file: any) => {
    const filePath = file.path;
    const outputDir = file.destination;
    const baseFilename = path.parse(file.filename).name;
    const isVideo = file.mimetype.startsWith('video');
    const isAudio = file.mimetype.startsWith('audio');
    
    let metadata: Record<string, any> = {};
    let thumbnail = null;
    let preview = null;
    let waveform = null;

    try {
        metadata = (await getMetadata(filePath)) as Record<string, any>;
    } catch (e) {
        console.error('Metadata extraction failed', e);
    }

    const duration = metadata.format?.duration || 0;
    const codecInfo = metadata.streams?.[0]?.codec_name || 'unknown';

    if (isVideo) {
        // Run video processing in parallel
        [thumbnail, waveform, preview] = await Promise.all([
            generateThumbnail(filePath, outputDir, baseFilename),
            generateWaveform(filePath, outputDir, baseFilename),
            generatePreview(filePath, outputDir, baseFilename)
        ]);
    } else if (isAudio) {
        waveform = await generateWaveform(filePath, outputDir, baseFilename);
    }

    return {
        duration,
        codecInfo,
        thumbnail,
        waveform,
        preview
    };
};
