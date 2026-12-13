import path from 'path';
import { separateStemsWithFFmpeg, processAudioFile } from '../../features/audio/services/ffmpegAudioService.js';
import { resolveLocalAudioPath, getAudioUploadsDir } from '../../features/audio/services/generationService.js';
import { emitJobProgress, emitJobCompleted, emitJobFailed } from '../utils/progress.js';

export const processAudioJob = async (job: any) => {
    const { taskType, audioUrl, stemType = 'vocals', noiseLevel = 'medium', userId } = job.data;
    const jobId = job.id;

    console.log(`🎵 [AudioProcessor] Starting audio job ${jobId} (${taskType})`);

    emitJobProgress(userId, {
        jobId,
        queueName: 'audio-processing',
        status: 'processing',
        progress: 10,
        stage: 'loading',
        message: `Analyzing audio for ${taskType}...`
    });

    try {
        const localPath = await (resolveLocalAudioPath as any)(audioUrl);

        if (taskType === 'stem_separation') {
            emitJobProgress(userId, {
                jobId,
                queueName: 'audio-processing',
                status: 'processing',
                progress: 35,
                stage: 'separating',
                message: 'Splitting audio into frequency stems (vocals, drums, bass, instruments)...'
            });

            const stemResults: any = await separateStemsWithFFmpeg(localPath);

            const stems = {
                vocals: `/uploads/audio/${path.basename(stemResults.vocals)}`,
                drums: `/uploads/audio/${path.basename(stemResults.drums)}`,
                bass: `/uploads/audio/${path.basename(stemResults.bass)}`,
                melody: `/uploads/audio/${path.basename(stemResults.melody)}`
            };

            emitJobCompleted(userId, {
                jobId,
                queueName: 'audio-processing',
                result: {
                    success: true,
                    stems,
                    primaryStem: stemType
                }
            });

            return { stems, primaryStem: stemType };
        } else if (taskType === 'noise_reduction') {
            emitJobProgress(userId, {
                jobId,
                queueName: 'audio-processing',
                status: 'processing',
                progress: 40,
                stage: 'denoising',
                message: 'Applying neural noise suppression profile...'
            });

            const processedPath = await processAudioFile(localPath, { noise_reduction: true, noiseLevel });
            const resultUrl = `/uploads/audio/${path.basename(processedPath)}`;

            emitJobCompleted(userId, {
                jobId,
                queueName: 'audio-processing',
                result: {
                    success: true,
                    audioUrl: resultUrl,
                    noiseLevel
                }
            });

            return { audioUrl: resultUrl, noiseLevel };
        } else {
            throw new Error(`Unsupported audio task: ${taskType}`);
        }
    } catch (err: any) {
        console.error(`❌ [AudioProcessor] Audio job ${jobId} failed:`, err);
        emitJobFailed(userId, { jobId, queueName: 'audio-processing', error: err.message });
        throw err;
    }
};
