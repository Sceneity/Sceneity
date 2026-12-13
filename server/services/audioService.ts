import ffmpeg from 'fluent-ffmpeg';
import ffmpegInstaller from '@ffmpeg-installer/ffmpeg';
import fs from 'fs';
import path from 'path';

// Setup ffmpeg path
ffmpeg.setFfmpegPath(ffmpegInstaller.path);

class AudioService {
    /**
     * Converts any audio file to standard MP3
     * @param {string} inputPath 
     * @param {string} outputPath 
     * @param {object} options (e.g. { normalize: true, bitrate: '192k' })
     * @returns {Promise<string>} outputPath
     */
    async processAudio(inputPath: any, outputPath: any, options: Record<string, any> = {}) {
        return new Promise((resolve, reject) => {
            let command = ffmpeg(inputPath);

            // Apply standard format
            command = command.format('mp3');

            if (options.bitrate) {
                command = command.audioBitrate(options.bitrate);
            } else {
                command = command.audioBitrate('192k');
            }

            if (options.normalize) {
                // simple volume normalization filter
                command = command.audioFilter('loudnorm');
            }

            if (options.metadata) {
                const { title, artist, album } = options.metadata;
                if (title) command.outputOptions(`-metadata title="${title}"`);
                if (artist) command.outputOptions(`-metadata artist="${artist}"`);
                if (album) command.outputOptions(`-metadata album="${album}"`);
            }

            command.on('end', () => {
                console.log(`[AudioService] Processing finished: ${outputPath}`);
                resolve(outputPath);
            })
            .on('error', (err: any) => {
                console.error(`[AudioService] Processing error:`, err);
                reject(err);
            })
            .save(outputPath);
        });
    }

    /**
     * Generates waveform data or an image (dummy implementation for now)
     */
    async generateWaveform(inputPath: any, outputPath: any) {
        // Here we could use ffmpeg to generate a waveform image 
        // or a library to extract peak data as JSON.
        // For now, just returning a mock path.
        return new Promise((resolve) => {
            setTimeout(() => {
                resolve('/mock/waveform.png');
            }, 500);
        });
    }
}

export default new AudioService();
