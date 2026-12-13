import crypto from 'crypto';
import pool from '../../../config/db.js';
import { 
    callImage, 
    callVideo, 
    callVoice, 
    callMusic, 
    callSoundEffect 
} from '../../../providers/router.js';
import { calculateTaskCredits } from '../../../config/credits.js';
import { deductCredits } from '../../../middlewares/pricingMiddleware.js';
import { getCreditAvailability } from '../../../services/creditWalletService.js';
import storyboardAiService from './storyboardAiService.js';
import continuityEngine from './continuityEngine.js';
import storyboardRepository from '../repositories/storyboardRepository.js';

export class StoryboardGenerationService {
    /**
     * Computes a deterministic SHA-256 hash to avoid duplicate generations and duplicate billing.
     */
    generateIdempotencyKey(data: any) {
        return crypto
            .createHash('sha256')
            .update(JSON.stringify(data))
            .digest('hex')
            .slice(0, 32);
    }

    /**
     * Resolves voice_id and character profile for a shot if assigned.
     */
    async resolveCharacterVoice(characterId: any) {
        if (!characterId) return { voiceId: '21m00Tcm4TlvDq8ikWAM', voiceTimbre: 'neutral' }; // Default Rachel
        try {
            const res = await pool.query(
                'SELECT voice_id, voice_timbre, name FROM storyboard_characters WHERE id = $1',
                [characterId]
            );
            if (res.rows.length > 0) {
                const char = res.rows[0];
                return {
                    voiceId: char.voice_id || '21m00Tcm4TlvDq8ikWAM',
                    voiceTimbre: char.voice_timbre || 'neutral',
                    characterName: char.name
                };
            }
        } catch (err: any) {
            console.warn('⚠️ [StoryboardGenerationService] Character voice lookup warning:', err.message);
        }
        return { voiceId: '21m00Tcm4TlvDq8ikWAM', voiceTimbre: 'neutral' };
    }

    /**
     * Resolves character outfits and location variants to build an enhanced visual prompt.
     */
    async resolveShotPromptContext(shot: any) {
        let basePrompt = shot.visual_prompt || shot.title || '';
        const contextParts = [basePrompt];

        // 1. Character & Outfit Context
        if (shot.character_id) {
            try {
                const charRes = await pool.query(
                    'SELECT name, description, wardrobe, physical_attributes FROM storyboard_characters WHERE id = $1',
                    [shot.character_id]
                );
                if (charRes.rows.length > 0) {
                    const char = charRes.rows[0];
                    let outfitDesc = '';
                    if (shot.outfit_id) {
                        const outfitRes = await pool.query(
                            'SELECT name, style FROM storyboard_character_outfits WHERE id = $1',
                            [shot.outfit_id]
                        );
                        if (outfitRes.rows.length > 0) {
                            outfitDesc = `wearing ${outfitRes.rows[0].name} (${outfitRes.rows[0].style || ''})`;
                        }
                    } else if (char.wardrobe) {
                        const wardrobeStr = typeof char.wardrobe === 'string'
                            ? char.wardrobe
                            : Array.isArray(char.wardrobe)
                                ? char.wardrobe.map((w: any) => w.name || w.description || '').filter(Boolean).join(', ')
                                : '';
                        if (wardrobeStr) outfitDesc = `wearing ${wardrobeStr}`;
                    }
                    const appearanceStr = char.description || (char.physical_attributes && typeof char.physical_attributes === 'object' ? Object.values(char.physical_attributes).filter(Boolean).join(', ') : '');
                    contextParts.push(`featuring ${char.name} (${appearanceStr} ${outfitDesc})`.trim());
                }
            } catch (err: any) {
                console.warn('⚠️ [StoryboardGenerationService] Character context lookup error:', err.message);
            }
        }

        // 2. Location Variant Context
        if (shot.location_id) {
            try {
                const locRes = await pool.query(
                    'SELECT name, type, description, environment_details FROM storyboard_locations WHERE id = $1',
                    [shot.location_id]
                );
                if (locRes.rows.length > 0) {
                    const loc = locRes.rows[0];
                    let variantDesc = '';
                    let lightingDesc = (loc.environment_details && typeof loc.environment_details === 'object' && loc.environment_details.lighting)
                        ? loc.environment_details.lighting
                        : 'cinematic lighting';

                    if (shot.location_variant_id) {
                        const varRes = await pool.query(
                            'SELECT name, description, lighting FROM storyboard_location_variants WHERE id = $1',
                            [shot.location_variant_id]
                        );
                        if (varRes.rows.length > 0) {
                            variantDesc = `area: ${varRes.rows[0].name} (${varRes.rows[0].description || ''})`;
                            if (varRes.rows[0].lighting) lightingDesc = varRes.rows[0].lighting;
                        }
                    }
                    contextParts.push(`setting: ${loc.name} ${variantDesc} with ${lightingDesc}`.trim());
                }
            } catch (err: any) {
                console.warn('⚠️ [StoryboardGenerationService] Location context lookup error:', err.message);
            }
        }

        // 3. Technical Cinematography specifications
        const cameraSpecs = [
            shot.framing || shot.shot_type || 'medium',
            shot.camera_angle ? `${shot.camera_angle.replace(/_/g, ' ')} angle` : null,
            shot.movement ? `${shot.movement.replace(/_/g, ' ')} camera movement` : null,
            shot.focal_length ? `${shot.focal_length} lens` : null,
            shot.composition ? `${shot.composition.replace(/_/g, ' ')} composition` : null,
            shot.lighting ? `${shot.lighting.replace(/_/g, ' ')} lighting` : null
        ].filter(Boolean).join(', ');

        if (cameraSpecs) {
            contextParts.push(cameraSpecs);
        }

        if (shot.action) {
            contextParts.push(`action: ${shot.action}`);
        }

        // 4. Enforce 5 Reference Locks if enabled
        const isLocked = shot.is_locked || shot.continuity_lock || {};
        if (isLocked.character) contextParts.push('[LOCKED CHARACTER IDENTITY & FACE]');
        if (isLocked.location) contextParts.push('[LOCKED LOCATION & ENVIRONMENT]');
        if (isLocked.lighting) contextParts.push(`[LOCKED LIGHTING: ${shot.lighting || 'cinematic'}]`);
        if (isLocked.camera) contextParts.push(`[LOCKED CAMERA: ${shot.focal_length || '35mm'} lens, ${shot.camera_angle || 'eye_level'}]`);
        if (isLocked.style) contextParts.push(`[LOCKED STYLE: ${shot.style_preset || 'cinematic'}]`);

        return contextParts.filter(Boolean).join('. ');
    }

    /**
     * Central Generation Job Creator with Idempotency Protection
     */
    async createOrGetJob({
        storyboardId,
        sceneId,
        shotId,
        type,
        provider,
        model,
        requestPayload,
        creditsNeeded,
        user
    }: any) {
        const userId = user?.id;
        const idempotencyKey = this.generateIdempotencyKey({
            shotId: shotId || sceneId || storyboardId,
            type,
            provider,
            model,
            payload: requestPayload
        });

        // 1. Check for existing identical job
        const existingJob = await pool.query(
            'SELECT * FROM generation_jobs WHERE idempotency_key = $1',
            [idempotencyKey]
        );

        if (existingJob.rows.length > 0) {
            const job = existingJob.rows[0];
            if (job.status === 'COMPLETED') {
                return {
                    cached: true,
                    job,
                    resultUrl: job.result?.url || job.response_metadata?.url,
                    creditsUsed: 0
                };
            }
            if (job.status === 'PROCESSING' || job.status === 'QUEUED') {
                return {
                    inProgress: true,
                    job
                };
            }
            if (job.status === 'FAILED') {
                // Retry previously failed job safely
                const retryRes = await pool.query(
                    `UPDATE generation_jobs 
                     SET status = 'QUEUED', error = NULL, error_code = NULL, result = NULL, updated_at = NOW()
                     WHERE id = $1
                     RETURNING *`,
                    [job.id]
                );
                return {
                    cached: false,
                    job: retryRes.rows[0]
                };
            }
        }

        // 2. Validate user credits
        const isAdmin = user?.role === 'admin' || user?.plan === 'admin';
        const skipBilling = Boolean(user?.skipBilling);

        if (!isAdmin && userId && !skipBilling) {
            const availability = await getCreditAvailability(userId, type);
            const currentCredits = availability.available || 0;
            if (currentCredits < creditsNeeded) {
                const err: any = new Error(`Insufficient credits. Required: ${creditsNeeded}, Available: ${currentCredits}`);
                err.status = 402;
                err.creditsNeeded = creditsNeeded;
                err.creditsAvailable = currentCredits;
                throw err;
            }
        }

        // 3. Create initial job record in generation_jobs with idempotency safety
        const jobId = `job_${Date.now()}_${crypto.randomUUID().slice(0, 8)}`;
        const insertRes = await pool.query(
            `INSERT INTO generation_jobs (
                id, storyboard_id, scene_id, shot_id, type, provider, model,
                status, idempotency_key, request_payload, credits_reserved, user_id,
                created_at, updated_at
            )
            VALUES ($1, $2, $3, $4, $5, $6, $7, 'QUEUED', $8, $9, $10, $11, NOW(), NOW())
            ON CONFLICT (idempotency_key) DO UPDATE 
            SET status = 'QUEUED', error = NULL, error_code = NULL, result = NULL, updated_at = NOW()
            RETURNING *`,
            [
                jobId,
                storyboardId || null,
                sceneId || null,
                shotId || null,
                type,
                provider,
                model || 'auto',
                idempotencyKey,
                JSON.stringify(requestPayload),
                isAdmin ? 0 : creditsNeeded,
                userId || null
            ]
        );

        return {
            cached: false,
            job: insertRes.rows[0]
        };
    }

    /**
     * Generates a visual frame (Image) using the Multi-Provider Gateway (fal.ai FLUX / OpenAI)
     */
    async generateShotImage({ shotId, storyboardId, user, options = {} }: any) {
        const shotRes = await pool.query('SELECT * FROM shots WHERE id = $1', [shotId]);
        if (shotRes.rows.length === 0) throw new Error('Shot not found');
        const shot = shotRes.rows[0];

        let enhancedPrompt = (options.prompt || '').trim();
        if (!enhancedPrompt) {
            enhancedPrompt = (shot.visual_prompt || shot.title || '').trim();
        }
        const context = await this.resolveShotPromptContext(shot);
        if (context && !enhancedPrompt.toLowerCase().includes(context.toLowerCase())) {
            enhancedPrompt = enhancedPrompt ? `${enhancedPrompt}. ${context}` : context;
        }
        if (!enhancedPrompt) {
            enhancedPrompt = 'Cinematic film still, high aesthetic quality, photorealistic, 8k resolution';
        }
        const providerName = options.provider || 'fal';
        const model = options.model || 'flux-schnell';
        const creditsNeeded = 15;

        // Idempotency check & job creation
        const jobResult = await this.createOrGetJob({
            storyboardId: storyboardId || shot.scene_id,
            sceneId: shot.scene_id,
            shotId,
            type: 'image',
            provider: providerName,
            model,
            requestPayload: { prompt: enhancedPrompt, quality: options.quality, ...options },
            creditsNeeded,
            user
        });

        if (jobResult.cached) {
            return {
                jobId: jobResult.job.id,
                status: 'COMPLETED',
                cached: true,
                resultUrl: jobResult.resultUrl,
                creditsUsed: 0
            };
        }

        const job = jobResult.job;

        try {
            await pool.query(
                `UPDATE generation_jobs SET status = 'PROCESSING', started_at = NOW(), updated_at = NOW() WHERE id = $1`,
                [job.id]
            );

            // Execute via Provider Router
            const genRes = await callImage({
                prompt: enhancedPrompt,
                model,
                quality: options.quality || 'standard',
                aspectRatio: options.aspectRatio || '16:9',
                negativePrompt: shot.negative_prompt || options.negativePrompt || '',
                user
            });

            const resultUrl = typeof genRes === 'string'
                ? genRes
                : genRes.url || genRes.imageUrl || genRes.output?.[0] || '';

            if (!resultUrl) {
                throw new Error('Image provider failed to return an image URL.');
            }

            // Deduct credits
            const isAdmin = user?.role === 'admin' || user?.plan === 'admin';
            if (!isAdmin && user?.id && !user?.skipBilling) {
                await deductCredits(user.id, creditsNeeded, 'image_generation', {
                    service: 'image',
                    model,
                    metadata: { jobId: job.id, shotId }
                });
            }

            // Save Asset & Update Shot
            const assetId = `ast_${crypto.randomUUID().slice(0, 16)}`;
            await pool.query(
                `UPDATE shots 
                 SET metadata = jsonb_set(COALESCE(metadata, '{}'::jsonb), '{imageUrl}', to_jsonb($1::text)),
                     status = 'image_ready',
                     updated_at = NOW()
                 WHERE id = $2`,
                [resultUrl, shotId]
            );

            // Update Job Status
            await pool.query(
                `UPDATE generation_jobs 
                 SET status = 'COMPLETED',
                     result = $1,
                     response_metadata = $2,
                     credits_used = $3,
                     completed_at = NOW(),
                     updated_at = NOW()
                 WHERE id = $4`,
                [
                    JSON.stringify({ url: resultUrl, assetId }),
                    JSON.stringify(typeof genRes === 'object' ? genRes : { url: resultUrl }),
                    isAdmin ? 0 : creditsNeeded,
                    job.id
                ]
            );

            // Record in shot_generations
            await pool.query(
                `INSERT INTO shot_generations (shot_id, user_id, type, prompt, result_url, credits_used, status)
                 VALUES ($1, $2, 'image', $3, $4, $5, 'completed')`,
                [shotId, user?.id || null, enhancedPrompt, resultUrl, isAdmin ? 0 : creditsNeeded]
            );

            return {
                jobId: job.id,
                status: 'COMPLETED',
                resultUrl,
                creditsUsed: isAdmin ? 0 : creditsNeeded
            };
        } catch (err: any) {
            console.error('Image generation error:', err);
            await pool.query(
                `UPDATE generation_jobs 
                 SET status = 'FAILED', error = $1, error_code = 'GEN_IMAGE_FAIL', updated_at = NOW()
                 WHERE id = $2`,
                [err.message, job.id]
            );
            throw err;
        }
    }

    /**
     * Generates a video clip (Runway / Kling / Minimax) using Image-to-Video or Text-to-Video
     */
    async generateShotVideo({ shotId, storyboardId, user, options = {} }: any) {
        const shotRes = await pool.query('SELECT * FROM shots WHERE id = $1', [shotId]);
        if (shotRes.rows.length === 0) throw new Error('Shot not found');
        const shot = shotRes.rows[0];

        const prompt = options.prompt || shot.visual_prompt || shot.title;
        const imageUrl = options.imageUrl || shot.metadata?.imageUrl || null;
        const duration = options.duration || Number(shot.duration) || 5.0;
        const providerName = options.provider || 'runway';
        const model = options.model || 'runway';
        const creditsNeeded = 25;

        const jobResult = await this.createOrGetJob({
            storyboardId: storyboardId || shot.scene_id,
            sceneId: shot.scene_id,
            shotId,
            type: 'video',
            provider: providerName,
            model,
            requestPayload: { prompt, imageUrl, duration, ...options },
            creditsNeeded,
            user
        });

        if (jobResult.cached) {
            return {
                jobId: jobResult.job.id,
                status: 'COMPLETED',
                cached: true,
                resultUrl: jobResult.resultUrl,
                creditsUsed: 0
            };
        }

        const job = jobResult.job;

        try {
            await pool.query(
                `UPDATE generation_jobs SET status = 'PROCESSING', started_at = NOW(), updated_at = NOW() WHERE id = $1`,
                [job.id]
            );

            const genRes = await callVideo({
                prompt,
                imageUrl,
                duration: Math.round(duration),
                model,
                cameraMotion: shot.movement || 'auto',
                aspectRatio: options.aspectRatio || '16:9',
                user
            });

            const resultUrl = typeof genRes === 'string'
                ? genRes
                : genRes.url || genRes.videoUrl || genRes.output?.[0] || '';

            if (!resultUrl) {
                throw new Error('Video provider failed to return a video URL.');
            }

            const isAdmin = user?.role === 'admin' || user?.plan === 'admin';
            if (!isAdmin && user?.id && !user?.skipBilling) {
                await deductCredits(user.id, creditsNeeded, 'video_generation', {
                    service: 'video',
                    model,
                    metadata: { jobId: job.id, shotId }
                });
            }

            // Update shot
            await pool.query(
                `UPDATE shots 
                 SET metadata = jsonb_set(COALESCE(metadata, '{}'::jsonb), '{videoUrl}', to_jsonb($1::text)),
                     status = 'video_ready',
                     updated_at = NOW()
                 WHERE id = $2`,
                [resultUrl, shotId]
            );

            // Complete job
            await pool.query(
                `UPDATE generation_jobs 
                 SET status = 'COMPLETED',
                     result = $1,
                     response_metadata = $2,
                     credits_used = $3,
                     completed_at = NOW(),
                     updated_at = NOW()
                 WHERE id = $4`,
                [
                    JSON.stringify({ url: resultUrl }),
                    JSON.stringify(typeof genRes === 'object' ? genRes : { url: resultUrl }),
                    isAdmin ? 0 : creditsNeeded,
                    job.id
                ]
            );

            await pool.query(
                `INSERT INTO shot_generations (shot_id, user_id, type, prompt, result_url, credits_used, status)
                 VALUES ($1, $2, 'video', $3, $4, $5, 'completed')`,
                [shotId, user?.id || null, prompt, resultUrl, isAdmin ? 0 : creditsNeeded]
            );

            return {
                jobId: job.id,
                status: 'COMPLETED',
                resultUrl,
                creditsUsed: isAdmin ? 0 : creditsNeeded
            };
        } catch (err: any) {
            console.error('Video generation error:', err);
            await pool.query(
                `UPDATE generation_jobs 
                 SET status = 'FAILED', error = $1, error_code = 'GEN_VIDEO_FAIL', updated_at = NOW()
                 WHERE id = $2`,
                [err.message, job.id]
            );
            throw err;
        }
    }

    /**
     * Generates character dialogue / voiceover with ElevenLabs Voice Consistency
     */
    async generateShotVoice({ shotId, storyboardId, user, options = {} }: any) {
        const shotRes = await pool.query('SELECT * FROM shots WHERE id = $1', [shotId]);
        if (shotRes.rows.length === 0) throw new Error('Shot not found');
        const shot = shotRes.rows[0];

        const text = options.text || shot.voiceover_text || shot.dialogue;
        if (!text) throw new Error('No dialogue or voiceover text specified for this shot.');

        // Resolve Character Voice from Bible
        const characterVoice = await this.resolveCharacterVoice(shot.character_id);
        const voiceId = options.voiceId || characterVoice.voiceId;
        const providerName = 'elevenlabs';
        const creditsNeeded = 5;

        const jobResult = await this.createOrGetJob({
            storyboardId: storyboardId || shot.scene_id,
            sceneId: shot.scene_id,
            shotId,
            type: 'voice',
            provider: providerName,
            model: 'eleven_multilingual_v2',
            requestPayload: { text, voiceId, emotion: options.emotion, ...options },
            creditsNeeded,
            user
        });

        if (jobResult.cached) {
            return {
                jobId: jobResult.job.id,
                status: 'COMPLETED',
                cached: true,
                resultUrl: jobResult.resultUrl,
                creditsUsed: 0
            };
        }

        const job = jobResult.job;

        try {
            await pool.query(
                `UPDATE generation_jobs SET status = 'PROCESSING', started_at = NOW(), updated_at = NOW() WHERE id = $1`,
                [job.id]
            );

            const genRes = await callVoice({
                prompt: text,
                text,
                voiceId,
                emotion: options.emotion || characterVoice.voiceTimbre || 'neutral',
                user
            });

            const resultUrl = typeof genRes === 'string'
                ? genRes
                : genRes.url || genRes.audioUrl || (genRes instanceof Buffer ? `data:audio/mp3;base64,${genRes.toString('base64')}` : '');

            const isAdmin = user?.role === 'admin' || user?.plan === 'admin';
            if (!isAdmin && user?.id && !user?.skipBilling) {
                await deductCredits(user.id, creditsNeeded, 'voice_generation', {
                    service: 'voice',
                    model: 'elevenlabs',
                    metadata: { jobId: job.id, shotId, voiceId }
                });
            }

            // Update shot
            await pool.query(
                `UPDATE shots 
                 SET metadata = jsonb_set(COALESCE(metadata, '{}'::jsonb), '{audioUrl}', to_jsonb($1::text)),
                     status = 'audio_ready',
                     updated_at = NOW()
                 WHERE id = $2`,
                [resultUrl, shotId]
            );

            // Complete job
            await pool.query(
                `UPDATE generation_jobs 
                 SET status = 'COMPLETED',
                     result = $1,
                     response_metadata = $2,
                     credits_used = $3,
                     completed_at = NOW(),
                     updated_at = NOW()
                 WHERE id = $4`,
                [
                    JSON.stringify({ url: resultUrl, voiceId }),
                    JSON.stringify(typeof genRes === 'object' ? genRes : { url: resultUrl }),
                    isAdmin ? 0 : creditsNeeded,
                    job.id
                ]
            );

            await pool.query(
                `INSERT INTO shot_generations (shot_id, user_id, type, prompt, result_url, credits_used, status)
                 VALUES ($1, $2, 'voiceover', $3, $4, $5, 'completed')`,
                [shotId, user?.id || null, text, resultUrl, isAdmin ? 0 : creditsNeeded]
            );

            return {
                jobId: job.id,
                status: 'COMPLETED',
                resultUrl,
                voiceId,
                creditsUsed: isAdmin ? 0 : creditsNeeded
            };
        } catch (err: any) {
            console.error('Voice generation error:', err);
            await pool.query(
                `UPDATE generation_jobs 
                 SET status = 'FAILED', error = $1, error_code = 'GEN_VOICE_FAIL', updated_at = NOW()
                 WHERE id = $2`,
                [err.message, job.id]
            );
            throw err;
        }
    }

    /**
     * Generates a sound effect (SFX) with ElevenLabs
     */
    async generateShotSfx({ shotId, storyboardId, user, options = {} }: any) {
        const shotRes = await pool.query('SELECT * FROM shots WHERE id = $1', [shotId]);
        if (shotRes.rows.length === 0) throw new Error('Shot not found');
        const shot = shotRes.rows[0];

        const prompt = options.prompt || shot.sfx_text || 'Cinematic sound effect';
        const creditsNeeded = 5;

        const jobResult = await this.createOrGetJob({
            storyboardId: storyboardId || shot.scene_id,
            sceneId: shot.scene_id,
            shotId,
            type: 'sfx',
            provider: 'elevenlabs',
            model: 'eleven_text_to_sound_v2',
            requestPayload: { prompt, ...options },
            creditsNeeded,
            user
        });

        if (jobResult.cached) {
            return {
                jobId: jobResult.job.id,
                status: 'COMPLETED',
                cached: true,
                resultUrl: jobResult.resultUrl,
                creditsUsed: 0
            };
        }

        const job = jobResult.job;

        try {
            await pool.query(
                `UPDATE generation_jobs SET status = 'PROCESSING', started_at = NOW(), updated_at = NOW() WHERE id = $1`,
                [job.id]
            );

            const genRes = await callSoundEffect(prompt, {
                durationSeconds: options.durationSeconds || 3,
                user
            });

            const resultUrl = typeof genRes === 'string' ? genRes : genRes.url || '';

            const isAdmin = user?.role === 'admin' || user?.plan === 'admin';
            if (!isAdmin && user?.id && !user?.skipBilling) {
                await deductCredits(user.id, creditsNeeded, 'sfx_generation', {
                    service: 'sfx',
                    metadata: { jobId: job.id, shotId }
                });
            }

            // Save SFX into shot metadata
            await pool.query(
                `UPDATE shots 
                 SET metadata = jsonb_set(COALESCE(metadata, '{}'::jsonb), '{sfxUrl}', to_jsonb($1::text)),
                     updated_at = NOW()
                 WHERE id = $2`,
                [resultUrl, shotId]
            );

            await pool.query(
                `UPDATE generation_jobs 
                 SET status = 'COMPLETED', result = $1, credits_used = $2, completed_at = NOW(), updated_at = NOW()
                 WHERE id = $3`,
                [JSON.stringify({ url: resultUrl }), isAdmin ? 0 : creditsNeeded, job.id]
            );

            return {
                jobId: job.id,
                status: 'COMPLETED',
                resultUrl,
                creditsUsed: isAdmin ? 0 : creditsNeeded
            };
        } catch (err: any) {
            console.error('SFX generation error:', err);
            await pool.query(
                `UPDATE generation_jobs 
                 SET status = 'FAILED', error = $1, error_code = 'GEN_SFX_FAIL', updated_at = NOW()
                 WHERE id = $2`,
                [err.message, job.id]
            );
            throw err;
        }
    }

    /**
     * Generates scene-level background music (Suno / ElevenLabs)
     */
    async generateSceneMusic({ sceneId, storyboardId, user, options = {} }: any) {
        const sceneRes = await pool.query('SELECT * FROM scenes WHERE id = $1', [sceneId]);
        if (sceneRes.rows.length === 0) throw new Error('Scene not found');
        const scene = sceneRes.rows[0];

        const prompt = options.prompt || scene.music_mood || scene.description || 'Cinematic orchestral soundtrack';
        const creditsNeeded = 20;

        const jobResult = await this.createOrGetJob({
            storyboardId: storyboardId || scene.storyboard_id,
            sceneId,
            shotId: null,
            type: 'music',
            provider: 'suno',
            model: 'music_v1',
            requestPayload: { prompt, mood: scene.music_mood, ...options },
            creditsNeeded,
            user
        });

        if (jobResult.cached) {
            return {
                jobId: jobResult.job.id,
                status: 'COMPLETED',
                cached: true,
                resultUrl: jobResult.resultUrl,
                creditsUsed: 0
            };
        }

        const job = jobResult.job;

        try {
            await pool.query(
                `UPDATE generation_jobs SET status = 'PROCESSING', started_at = NOW(), updated_at = NOW() WHERE id = $1`,
                [job.id]
            );

            const genRes = await (callMusic as any)({
                prompt,
                duration: options.durationSeconds || Math.round(Number(scene.duration) || 30),
                mood: options.mood || scene.music_mood,
                user
            });

            const resultUrl = typeof genRes === 'string' ? genRes : genRes.url || genRes.audioUrl || '';

            const isAdmin = user?.role === 'admin' || user?.plan === 'admin';
            if (!isAdmin && user?.id && !user?.skipBilling) {
                await deductCredits(user.id, creditsNeeded, 'music_generation', {
                    service: 'music',
                    metadata: { jobId: job.id, sceneId }
                });
            }

            await pool.query(
                `UPDATE scenes 
                 SET metadata = jsonb_set(COALESCE(metadata, '{}'::jsonb), '{musicUrl}', to_jsonb($1::text)),
                     updated_at = NOW()
                 WHERE id = $2`,
                [resultUrl, sceneId]
            );

            await pool.query(
                `UPDATE generation_jobs 
                 SET status = 'COMPLETED', result = $1, credits_used = $2, completed_at = NOW(), updated_at = NOW()
                 WHERE id = $3`,
                [JSON.stringify({ url: resultUrl }), isAdmin ? 0 : creditsNeeded, job.id]
            );

            return {
                jobId: job.id,
                status: 'COMPLETED',
                resultUrl,
                creditsUsed: isAdmin ? 0 : creditsNeeded
            };
        } catch (err: any) {
            console.error('Music generation error:', err);
            await pool.query(
                `UPDATE generation_jobs 
                 SET status = 'FAILED', error = $1, error_code = 'GEN_MUSIC_FAIL', updated_at = NOW()
                 WHERE id = $2`,
                [err.message, job.id]
            );
            throw err;
        }
    }

    /**
     * Batch Generates all missing media in a project
     */
    async generateProjectAll({ storyboard, sceneId = null, modality = 'image', user, options = {} }: any) {
        const scenes = sceneId
            ? (storyboard.scenes || []).filter((s: any) => s.id === sceneId)
            : (storyboard.scenes || []);

        const results: any[] = [];
        for (const scene of scenes) {
            for (const shot of scene.shots || []) {
                try {
                    let res;
                    if (modality === 'image' && !shot.metadata?.imageUrl && !shot.image_url) {
                        res = await this.generateShotImage({ shotId: shot.id, storyboardId: storyboard.id, user, options });
                        results.push({ shotId: shot.id, type: 'image', success: true, ...res });
                    } else if (modality === 'video' && !shot.metadata?.videoUrl && !shot.video_url) {
                        res = await this.generateShotVideo({ shotId: shot.id, storyboardId: storyboard.id, user, options });
                        results.push({ shotId: shot.id, type: 'video', success: true, ...res });
                    } else if ((modality === 'voice' || modality === 'voiceover') && (shot.voiceover_text || shot.dialogue) && !shot.metadata?.audioUrl && !shot.audio_url) {
                        res = await this.generateShotVoice({ shotId: shot.id, storyboardId: storyboard.id, user, options });
                        results.push({ shotId: shot.id, type: 'voice', success: true, ...res });
                    }
                } catch (err: any) {
                    results.push({ shotId: shot.id, type: modality, success: false, error: err.message });
                }
            }
        }

        return {
            totalRequested: results.length,
            completedCount: results.filter(r => r.success).length,
            failedCount: results.filter(r => !r.success).length,
            results
        };
    }

    /**
     * Gets Job Status by ID
     */
    async getJobStatus(jobId: any, userId: any) {
        const res = await pool.query(
            'SELECT * FROM generation_jobs WHERE id = $1',
            [jobId]
        );
        if (res.rows.length === 0) return null;
        return res.rows[0];
    }

    /**
     * Cancels a Queued/Processing Job
     */
    async cancelJob(jobId: any, userId: any) {
        const res = await pool.query(
            `UPDATE generation_jobs 
             SET status = 'CANCELLED', updated_at = NOW() 
             WHERE id = $1 AND status IN ('QUEUED', 'PROCESSING')
             RETURNING *`,
            [jobId]
        );
        return res.rows[0] || null;
    }

    /**
     * AI Media Router: Provider independence for Image, Video, Voice, SFX, and Music
     */
    routeMediaTask({ task, quality = 'standard', providerPreference = null }: any) {
        const routes = {
            image: {
                primary: { provider: 'fal', model: 'flux-schnell', label: 'FLUX.1 Schnell via fal.ai' },
                fallbacks: [
                    { provider: 'openai', model: 'dall-e-3', label: 'OpenAI DALL-E 3' },
                    { provider: 'gemini', model: 'imagen-3', label: 'Google Imagen 3' }
                ]
            },
            video: {
                primary: { provider: 'runway', model: 'gen3a_turbo', label: 'Runway Gen-3 Alpha Turbo' },
                fallbacks: [
                    { provider: 'kling', model: 'kling_v1', label: 'Kling AI 1.5' },
                    { provider: 'luma', model: 'dream-machine', label: 'Luma Dream Machine' }
                ]
            },
            voice: {
                primary: { provider: 'elevenlabs', model: 'eleven_multilingual_v2', label: 'ElevenLabs Multilingual v2' },
                fallbacks: [
                    { provider: 'openai', model: 'tts-1-hd', label: 'OpenAI TTS HD' },
                    { provider: 'google', model: 'journey', label: 'Google Cloud TTS' }
                ]
            },
            sfx: {
                primary: { provider: 'elevenlabs', model: 'sound-effects', label: 'ElevenLabs SFX' },
                fallbacks: [
                    { provider: 'meta', model: 'audiocraft', label: 'AudioCraft' }
                ]
            },
            music: {
                primary: { provider: 'suno', model: 'music_v1', label: 'Suno AI Soundtrack' },
                fallbacks: [
                    { provider: 'elevenlabs', model: 'music', label: 'ElevenLabs Music' }
                ]
            }
        };

        const taskRoute = (routes as Record<string, any>)[task] || routes.image;
        if (providerPreference) {
            const all = [taskRoute.primary, ...taskRoute.fallbacks];
            const found = all.find(p => p.provider === providerPreference);
            if (found) return { selected: found, allRoutes: taskRoute };
        }
        return { selected: taskRoute.primary, allRoutes: taskRoute };
    }

    /**
     * Automated End-to-End Generate Final Video Pipeline:
     * Approved Storyboard -> Pre-flight Audit -> Lock Continuity -> Generate Shots (ImageRouter) ->
     * Animate Video (VideoRouter) -> Synthesize Dialogue (VoiceRouter) -> Generate Soundtrack (MusicRouter) ->
     * Assemble Master Timeline Handoff.
     */
    async generateFinalVideoPipeline(storyboardId: any, userId: any, options: Record<string, any> = {}) {
        const sb = await storyboardRepository.getStoryboardById(storyboardId, userId);
        if (!sb) throw new Error('Storyboard not found');

        const scenes = sb.scenes || [];
        const allShots = scenes.flatMap((s: any) => s.shots || []);
        if (allShots.length === 0) throw new Error('Storyboard has no shots to generate');

        const pipelineId = `pipe_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`;
        const user = { id: userId, role: options.role, plan: options.plan, skipBilling: options.skipBilling };
        const results: Record<string, any> = {
            pipelineId,
            storyboardId,
            status: 'PROCESSING',
            stepsCompleted: [] as any[],
            imagesGenerated: 0,
            videosGenerated: 0,
            voicesGenerated: 0,
            musicTracksGenerated: 0,
            errors: [] as any[]
        };

        // Step 1: Pre-flight Continuity Audit
        const audit = continuityEngine.auditStoryboard(scenes, {
            characters: sb.characters || [],
            locations: sb.locations || [],
            props: sb.props || []
        });
        results.continuityAudit = {
            overallScore: audit.overallScore,
            warningsCount: audit.warningsCount,
            scores: audit.scores
        };
        results.stepsCompleted.push('Pre-flight Continuity Audit');

        // Step 2: Route & Generate Missing Images for all shots
        for (const shot of allShots) {
            if (!shot.image_url && !shot.metadata?.imageUrl) {
                try {
                    await this.generateShotImage({
                        shotId: shot.id,
                        storyboardId,
                        user,
                        options: { quality: options.quality || 'standard' }
                    });
                    results.imagesGenerated++;
                } catch (e: any) {
                    results.errors.push({ shotId: shot.id, step: 'image', error: e.message });
                }
            }
        }
        results.stepsCompleted.push('Visual Shots Render (ImageRouter)');

        // Step 3: Route & Generate Videos for all shots (if requested or in video mode)
        if (options.generateVideos !== false) {
            for (const shot of allShots) {
                if (!shot.video_url && !shot.metadata?.videoUrl) {
                    try {
                        await this.generateShotVideo({
                            shotId: shot.id,
                            storyboardId,
                            user,
                            options: { duration: Number(shot.duration) || 3.0 }
                        });
                        results.videosGenerated++;
                    } catch (e: any) {
                        results.errors.push({ shotId: shot.id, step: 'video', error: e.message });
                    }
                }
            }
            results.stepsCompleted.push('Video Animation (VideoRouter)');
        }

        // Step 4: Synthesize Voiceovers & Dialogue from Character Bible
        for (const shot of allShots) {
            const text = shot.dialogue || shot.voiceover_text;
            if (text && !shot.audio_url && !shot.metadata?.audioUrl) {
                try {
                    await this.generateShotVoice({
                        shotId: shot.id,
                        storyboardId,
                        user,
                        options: { text }
                    });
                    results.voicesGenerated++;
                } catch (e: any) {
                    results.errors.push({ shotId: shot.id, step: 'voice', error: e.message });
                }
            }
        }
        results.stepsCompleted.push('Voice Synthesis (VoiceRouter)');

        // Step 5: Generate Scene Soundtracks
        for (const scene of scenes) {
            if (!scene.metadata?.musicUrl) {
                try {
                    await this.generateSceneMusic({
                        sceneId: scene.id,
                        storyboardId,
                        user
                    });
                    results.musicTracksGenerated++;
                } catch (e) {
                    // Non-critical, continue
                }
            }
        }
        results.stepsCompleted.push('Soundtrack Generation (MusicRouter)');

        // Step 6: Assemble Master Timeline Project
        const timelineProject = await storyboardRepository.exportToTimeline(storyboardId, userId);
        results.timelineProject = timelineProject;
        results.stepsCompleted.push('Master Timeline Assembly');

        results.status = 'COMPLETED';
        return results;
    }
}

export default new StoryboardGenerationService();
