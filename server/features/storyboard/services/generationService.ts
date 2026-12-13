import crypto from 'crypto';
import generationRepository from '../repositories/generationRepository.js';
import shotRepository from '../repositories/shotRepository.js';
import sceneRepository from '../repositories/sceneRepository.js';
import generationWorker from '../workers/generationWorker.js';
import { getCreditAvailability } from '../../../services/creditWalletService.js';

export class GenerationService {
    generateIdempotencyKey(data: any) {
        return crypto
            .createHash('sha256')
            .update(JSON.stringify(data))
            .digest('hex')
            .slice(0, 32);
    }

    getEstimatedCredits(type: any) {
        switch (type) {
            case 'video': return 25;
            case 'image': return 10;
            case 'voice': return 5;
            case 'music': return 15;
            case 'sfx': return 5;
            default: return 10;
        }
    }

    async requestShotGeneration({ shotId, type = 'image', options = {}, user }: any) {
        const shot = await shotRepository.getShotById(shotId);
        if (!shot) throw new Error('Shot not found');

        const scene = await sceneRepository.getSceneById(shot.scene_id);
        const creditsNeeded = user?.isAdmin ? 0 : this.getEstimatedCredits(type);

        // 1. Credit Check & Reservation Check
        if (user?.id && creditsNeeded > 0) {
            const availability = await getCreditAvailability(user.id, `${type}_generation`).catch(() => ({ available: 1000 }));
            const currentCredits = availability.available || 0;
            if (currentCredits < creditsNeeded) {
                const err: any = new Error(`Insufficient credits. Required: ${creditsNeeded}, Available: ${currentCredits}`);
                err.status = 402;
                err.creditsNeeded = creditsNeeded;
                err.creditsAvailable = currentCredits;
                throw err;
            }
        }

        // 2. Idempotency Check
        const idempotencyKey = this.generateIdempotencyKey({
            shotId,
            type,
            prompt: options.prompt || shot.visual_prompt,
            model: options.model,
            userId: user?.id
        });

        const existingJob = await generationRepository.getJobByIdempotencyKey(idempotencyKey);
        if (existingJob && ['QUEUED', 'PROCESSING'].includes(existingJob.status)) {
            return {
                jobId: existingJob.id,
                status: existingJob.status,
                creditsReserved: existingJob.credits_reserved,
                message: 'Generation job already in progress'
            };
        }

        // 3. Create Job with QUEUED status
        const job = await generationRepository.createJob({
            userId: user?.id,
            storyboardId: scene?.storyboard_id,
            sceneId: shot.scene_id,
            shotId: shot.id,
            type,
            provider: options.provider || 'sceneity_ai',
            model: options.model || (type === 'video' ? 'kling' : type === 'voice' ? 'elevenlabs' : 'flux-dev'),
            idempotencyKey,
            creditsReserved: creditsNeeded,
            requestPayload: {
                ...options,
                prompt: options.prompt || shot.visual_prompt || shot.title,
                negativePrompt: options.negativePrompt || shot.negative_prompt,
                imageUrl: options.imageUrl || (shot.linked_assets?.find((a: any) => a.role === 'storyboard_image')?.url) || null,
                text: options.text || shot.dialogue || shot.voiceover_text || '',
                aspectRatio: options.aspectRatio || '16:9'
            }
        });

        // 4. Update shot status to generating
        await shotRepository.updateShot(shotId, { status: 'generating' });

        // 5. Fire asynchronous worker
        generationWorker.processJobAsync(job.id);

        return {
            jobId: job.id,
            status: 'QUEUED',
            creditsReserved: creditsNeeded,
            shotId: shot.id
        };
    }

    async getJob(jobId: any) {
        const job = await generationRepository.getJobById(jobId);
        if (!job) throw new Error('Generation job not found');
        return job;
    }

    async cancelJob(jobId: any) {
        const job = await generationRepository.getJobById(jobId);
        if (!job) throw new Error('Generation job not found');
        if (['COMPLETED', 'FAILED'].includes(job.status)) {
            return { message: `Job already in final state: ${job.status}`, job };
        }
        const updated = await generationRepository.updateJobStatus(jobId, 'CANCELLED', {
            completedAt: true,
            errorMessage: 'Cancelled by user'
        });
        return { message: 'Job cancelled', job: updated };
    }

    async requestBatchGeneration({ storyboardId, sceneId, type = 'image', options = {}, user }: any) {
        let shotsToGenerate: any[] = [];
        if (sceneId) {
            shotsToGenerate = await shotRepository.getShotsBySceneId(sceneId);
        } else if (storyboardId) {
            const scenes = await sceneRepository.getScenesByStoryboardId(storyboardId);
            for (const sc of scenes) {
                const shots = await shotRepository.getShotsBySceneId(sc.id);
                shotsToGenerate.push(...shots);
            }
        }

        const enqueuedJobs: any[] = [];
        for (const shot of shotsToGenerate) {
            try {
                const res = await this.requestShotGeneration({
                    shotId: shot.id,
                    type,
                    options,
                    user
                });
                enqueuedJobs.push(res);
            } catch (err: any) {
                console.warn(`Skipped batch generation for shot ${shot.id}:`, err.message);
            }
        }

        return {
            totalEnqueued: enqueuedJobs.length,
            jobs: enqueuedJobs
        };
    }
}

export default new GenerationService();
