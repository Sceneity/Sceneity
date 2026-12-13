import pool from '../../../config/db.js';
import generationRepository from '../repositories/generationRepository.js';
import shotRepository from '../repositories/shotRepository.js';
import imageProvider from '../providers/image/imageProvider.js';
import videoProvider from '../providers/video/videoProvider.js';
import voiceProvider from '../providers/voice/voiceProvider.js';
import musicProvider from '../providers/music/musicProvider.js';
import sfxProvider from '../providers/sfx/sfxProvider.js';
import { deductCredits } from '../../../middlewares/pricingMiddleware.js';

export class GenerationWorker {
  activeJobs: any;
    constructor() {
        this.activeJobs = new Set();
    }

    /**
     * Enqueue and run a job asynchronously in the background.
     */
    async processJobAsync(jobId: any) {
        // Fire and forget, executes in event loop
        setImmediate(async () => {
            await this.executeJob(jobId);
        });
    }

    async executeJob(jobId: any) {
        if (this.activeJobs.has(jobId)) return;
        this.activeJobs.add(jobId);

        let job = await generationRepository.getJobById(jobId);
        if (!job || job.status === 'COMPLETED' || job.status === 'CANCELLED') {
            this.activeJobs.delete(jobId);
            return;
        }

        try {
            await generationRepository.updateJobStatus(jobId, 'PROCESSING', { startedAt: true });
            job = await generationRepository.getJobById(jobId);

            const payload = job.request_payload || {};
            const user = { id: job.user_id, isAdmin: false };
            let resultData = null;
            let mimeType = 'image/png';
            let mediaType = 'image';

            switch (job.type) {
                case 'image':
                    resultData = await imageProvider.generate({
                        prompt: payload.prompt || '',
                        model: payload.model || job.model,
                        aspectRatio: payload.aspectRatio || '16:9',
                        negativePrompt: payload.negativePrompt || '',
                        user
                    });
                    mimeType = 'image/png';
                    mediaType = 'image';
                    break;

                case 'video':
                    resultData = await videoProvider.generate({
                        prompt: payload.prompt || '',
                        imageUrl: payload.imageUrl || null,
                        duration: payload.duration || 4.0,
                        model: payload.model || job.model,
                        user
                    });
                    mimeType = 'video/mp4';
                    mediaType = 'video';
                    break;

                case 'voice':
                    resultData = await voiceProvider.generate({
                        text: payload.text || payload.dialogue || payload.voiceover || '',
                        voiceId: payload.voiceId || '21m00Tcm4TlvDq8ikWAM',
                        user
                    });
                    mimeType = 'audio/mpeg';
                    mediaType = 'audio';
                    break;

                case 'music':
                    resultData = await musicProvider.generate({
                        prompt: payload.prompt || '',
                        mood: payload.mood || 'cinematic',
                        duration: payload.duration || 15,
                        user
                    });
                    mimeType = 'audio/mpeg';
                    mediaType = 'audio';
                    break;

                case 'sfx':
                    resultData = await sfxProvider.generate({
                        prompt: payload.prompt || payload.sfxText || '',
                        user
                    });
                    mimeType = 'audio/mpeg';
                    mediaType = 'audio';
                    break;

                default:
                    throw new Error(`Unsupported generation job type: ${job.type}`);
            }

            const resultUrl = resultData.url;

            // 1. Create Media Asset record
            const assetRes = await pool.query(`
                INSERT INTO media_assets (
                    user_id, project_id, type, provider, original_url, cdn_url, url, thumbnail_url,
                    mime_type, processing_status, metadata, created_at, updated_at
                ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 'completed', $10, NOW(), NOW())
                RETURNING *;
            `, [
                job.user_id || null,
                job.storyboard_id || null,
                mediaType,
                resultData.provider || job.provider || 'ai',
                resultUrl,
                resultUrl,
                resultUrl,
                resultUrl,
                mimeType,
                JSON.stringify({ ...resultData, job_id: jobId })
            ]);
            const createdAsset = assetRes.rows[0];

            // 2. Link into generation_outputs
            await generationRepository.addJobOutput(jobId, createdAsset.id, mediaType, resultData);

            // 3. Link into shot_assets & update shot active media if shot_id exists
            if (job.shot_id) {
                await shotRepository.linkAsset(
                    job.shot_id,
                    createdAsset.id,
                    job.type === 'video' ? 'generated_video' : job.type === 'voice' ? 'voiceover' : 'generated_image',
                    1,
                    true,
                    resultData
                );

                const shotUpdates: Record<string, any> = { status: 'completed' };
                if (mediaType === 'image') shotUpdates.imageAssetId = createdAsset.id;
                else if (mediaType === 'video') shotUpdates.videoAssetId = createdAsset.id;
                else if (mediaType === 'audio') shotUpdates.audioAssetId = createdAsset.id;

                await shotRepository.updateShot(job.shot_id, shotUpdates);
            }

            // 4. Settle credits
            const creditsToSettle = job.credits_reserved || 0;
            if (job.user_id && creditsToSettle > 0) {
                try {
                    await deductCredits(job.user_id, creditsToSettle, `${job.type}_generation`, {
                        jobId,
                        shotId: job.shot_id,
                        storyboardId: job.storyboard_id
                    });
                } catch (creditErr: any) {
                    console.warn(`Credit settlement warning for job ${jobId}:`, creditErr.message);
                }
            }

            // 5. Log shot generation history
            if (job.shot_id) {
                await generationRepository.logShotGeneration({
                    shotId: job.shot_id,
                    userId: job.user_id,
                    type: job.type,
                    prompt: payload.prompt || payload.text || '',
                    resultUrl,
                    creditsUsed: creditsToSettle,
                    status: 'completed',
                    metadata: resultData
                });
            }

            // 6. Complete Job
            await generationRepository.updateJobStatus(jobId, 'COMPLETED', {
                completedAt: true,
                result: { ...resultData, url: resultUrl, assetId: createdAsset.id },
                creditsUsed: creditsToSettle
            });

        } catch (err: any) {
            console.error(`GenerationWorker job ${jobId} failed:`, err);
            // On failure: release reserved credits (no deduction taken)
            await generationRepository.updateJobStatus(jobId, 'FAILED', {
                completedAt: true,
                errorCode: err.code || 'GEN_ERROR',
                errorMessage: err.message || 'Generation failed',
                creditsUsed: 0
            });
            if (job.shot_id) {
                await shotRepository.updateShot(job.shot_id, { status: 'failed' }).catch(() => {});
            }
        } finally {
            this.activeJobs.delete(jobId);
        }
    }
}

export default new GenerationWorker();
