import BaseExecutor from '../base/BaseExecutor.js';
import ffmpeg from 'fluent-ffmpeg';
import ffmpegPath from 'ffmpeg-static';
import path from 'path';
import fs from 'fs';
import { v4 as uuidv4 } from 'uuid';

if (ffmpegPath) {
    ffmpeg.setFfmpegPath(ffmpegPath);
}

export class VideoTrimExecutor extends BaseExecutor {
    constructor() {
        super('video.trim', 'Video Trim', 'processing', 0);
    }

    async execute({ config = {}, inputs = {} }: Record<string, any>) {
        const videoUrl = inputs.video || config.videoUrl || null;
        if (!videoUrl) throw new Error('video.trim requires an input video');

        const startTime = Number(config.startTime) || 0;
        const duration = Number(config.duration) || 5;

        // Check if video is local file
        if (videoUrl.startsWith('/') || videoUrl.startsWith('uploads') || videoUrl.includes(':\\')) {
            const localPath = path.isAbsolute(videoUrl) ? videoUrl : path.resolve(process.cwd(), videoUrl);
            if (fs.existsSync(localPath)) {
                const outDir = path.resolve(process.cwd(), 'uploads/flow');
                if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true });
                const outFilename = `trimmed_${uuidv4()}.mp4`;
                const outPath = path.join(outDir, outFilename);

                await new Promise((resolve, reject) => {
                    ffmpeg(localPath)
                        .setStartTime(startTime)
                        .setDuration(duration)
                        .output(outPath)
                        .on('end', resolve)
                        .on('error', reject)
                        .run();
                });

                return {
                    video: `/uploads/flow/${outFilename}`,
                    duration,
                    startTime
                };
            }
        }

        // Return trimmed metadata reference
        return {
            video: videoUrl,
            startTime,
            duration
        };
    }
}

export default new VideoTrimExecutor();
