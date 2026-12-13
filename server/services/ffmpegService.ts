import ffmpeg from 'fluent-ffmpeg';
import ffmpegPath from 'ffmpeg-static';
import path from 'path';
import fs from 'fs';

if (ffmpegPath) ffmpeg.setFfmpegPath(ffmpegPath);

/**
 * Pro-Grade Video Render Engine
 * Handles: Trimming, Scaling, Normalization, Transitions, and Audio Mixing
 */
export const buildCinematicVideo = async (aspectRatio = '16:9', scenes: any, audioAssets: any, outputPath: any) => {
    return new Promise((resolve, reject) => {
        const command = ffmpeg();

        // 🎯 Set target dimensions based on Aspect Ratio
        let targetWidth = 1280;
        let targetHeight = 720;

        if (aspectRatio === '9:16') {
            targetWidth = 720;
            targetHeight = 1280;
        } else if (aspectRatio === '1:1') {
            targetWidth = 1080;
            targetHeight = 1080;
        }
        
        // 1. Process Inputs (Trimming & Looping)
        scenes.forEach((scene: any, i: any) => {
            if (!scene.mediaUrl) return;

            const inputOptions: any[] = [];
            
            // Handle Trimming for Videos
            if (scene.mediaType !== 'image') {
                if (scene.trim_start) inputOptions.push(`-ss ${scene.trim_start}`);
                inputOptions.push(`-t ${scene.duration || 5}`);
            } else {
                // Handle Static Images (Loop them)
                inputOptions.push('-loop 1', `-t ${scene.duration || 5}`);
            }

            command.input(scene.mediaUrl).inputOptions(inputOptions);
        });

        // Add Audio tracks if they exist
        if (audioAssets.musicUrl) {
            command.input(audioAssets.musicUrl);
        }

        // 2. Complex Filter Construction (Scaling, Normalization, Transitions)
        const videoFilterParts: any[] = [];
        
        // Step A: Scale, normalize, and apply effects to all video segments
        scenes.forEach((scene: any, i: any) => {
            const effects = scene.effects || { brightness: 0, contrast: 1, saturation: 1, blur: 0 };
            
            // Build filter chain for this segment
            const filters = [
                `scale=${targetWidth}:${targetHeight}:force_original_aspect_ratio=decrease`,
                `pad=${targetWidth}:${targetHeight}:(ow-iw)/2:(oh-ih)/2`,
                `fps=30`,
                `format=yuv420p`
            ];

            // Apply eq filter for brightness, contrast, saturation
            filters.push(`eq=brightness=${effects.brightness}:contrast=${effects.contrast}:saturation=${effects.saturation}`);

            // Apply blur if needed
            if (effects.blur > 0) {
                // Map 0-1 blur to 0-20 boxblur power
                const blurVal = effects.blur * 20;
                filters.push(`boxblur=${blurVal}`);
            }

            videoFilterParts.push(`[${i}:v]${filters.join(',')}[v_norm${i}]`);
            
            // Ensure audio exists for every segment (generate silence for images)
            if (scene.mediaType === 'image') {
                videoFilterParts.push(`aevalsrc=0:d=${scene.duration || 5}[a_norm${i}]`);
            } else {
                // For video, we assume an audio stream exists. If some videos have no audio,
                // a more complex probe would be needed, but this is a good baseline.
                videoFilterParts.push(`[${i}:a]anull[a_norm${i}]`); 
            }
        });

        // Step B: Chain Transitions (xfade for video, acrossfade for audio)
        let lastV = 'v_norm0';
        let lastA = 'a_norm0';
        let cumulativeOffset = scenes[0].duration;

        if (scenes.length === 1) {
            videoFilterParts.push(`[${lastV}]copy[vfinal]`);
            videoFilterParts.push(`[${lastA}]acopy[afinal]`);
        } else {
            for (let i = 1; i < scenes.length; i++) {
                const prevScene = scenes[i-1];
                const currentScene = scenes[i];
                const transType = prevScene.transition === 'none' ? 'fade' : (prevScene.transition || 'fade');
                const transDur = prevScene.transition === 'none' ? 0.001 : (prevScene.transitionDuration || 1);
                
                // xfade offset is the time in the cumulative stream where the transition begins
                const offset = cumulativeOffset - transDur;
                const outV = `v_chain${i}`;
                const outA = `a_chain${i}`;

                // Video transition
                videoFilterParts.push(`[${lastV}][v_norm${i}]xfade=transition=${transType}:duration=${transDur}:offset=${offset}[${outV}]`);
                // Audio transition
                videoFilterParts.push(`[${lastA}][a_norm${i}]acrossfade=d=${transDur}[${outA}]`);

                lastV = outV;
                lastA = outA;
                cumulativeOffset = offset + currentScene.duration;
            }
            videoFilterParts.push(`[${lastV}]copy[vfinal]`);
            videoFilterParts.push(`[${lastA}]acopy[afinal]`);
        }

        // Handle Background Music Mixing
        let finalAudio = '[afinal]';
        if (audioAssets.musicUrl) {
            const musicIdx = scenes.length;
            videoFilterParts.push(`[${musicIdx}:a]volume=0.3[bgm]`);
            videoFilterParts.push(`[afinal][bgm]amix=inputs=2:duration=first[amix_out]`);
            finalAudio = '[amix_out]';
        }

        command
            .complexFilter(videoFilterParts.join(';'))
            .outputOptions([
                '-map [vfinal]',
                `-map ${finalAudio}`,
                '-c:v libx264',
                '-preset fast',
                '-crf 22',
                '-c:a aac',
                '-b:a 192k',
                '-pix_fmt yuv420p',
                '-movflags +faststart'
            ])
            .on('start', (cmd: any) => console.log('🚀 FFmpeg starting:', cmd))
            .on('progress', (progress: any) => {
                console.log(`⏳ Rendering: ${Math.round(progress.percent || 0)}%`);
            })
            .on('end', () => {
                console.log('✅ Render complete!');
                resolve(outputPath);
            })
            .on('error', (err: any) => {
                console.error('❌ Render error:', err);
                reject(err);
            })
            .save(outputPath);
    });
};

/**
 * High-Fidelity Frame Sequence Encoder
 * Combines PNG frames into a high-quality MP4
 */
export const encodeFramesToVideo = async (framesDir: any, fps = 30, audioUrl: any, outputPath: any) => {
    return new Promise((resolve, reject) => {
        const command = ffmpeg();

        // 1. Input Frame Sequence
        // Assumes frames are named frame-0001.png, frame-0002.png, etc.
        command.input(path.join(framesDir, 'frame-%04d.png'))
               .inputFPS(fps);

        // 2. Input Audio if available
        if (audioUrl) {
            command.input(audioUrl);
        }

        // 3. Encoding Options
        const outputOptions = [
            '-c:v libx264',
            '-pix_fmt yuv420p',
            '-crf 18', // High quality
            '-preset medium'
        ];

        if (audioUrl) {
            outputOptions.push('-c:a aac', '-b:a 192k', '-shortest');
        }

        command
            .outputOptions(outputOptions)
            .on('start', (cmd: any) => console.log('🎞️ Encoding frames:', cmd))
            .on('end', () => {
                console.log('✅ Export complete!');
                resolve(outputPath);
            })
            .on('error', (err: any) => {
                console.error('❌ Encoding error:', err);
                reject(err);
            })
            .save(outputPath);
    });
};

