import crypto from 'crypto';
import pool from '../../config/db.js';
import { calculateTaskCredits } from '../../config/credits.js';
import { validateTierLimits } from '../../config/limits.js';
import { deductCredits } from '../../middlewares/pricingMiddleware.js';
import { getCreditAvailability } from '../../services/creditWalletService.js';
import { ingestAsset } from '../../services/assetIngestionService.js';
import { reserveGenerationCredits, settleGenerationCredits } from '../../services/creditSettlementService.js';
import {
    callImage,
    callVideo,
    callVoice,
    callMusic,
    callAI,
    callSoundEffect,
    callAmbience,
    callFoley
} from '../../providers/router.js';
import { estimateProviderCostUsd } from '../../providers/cost.js';

class GenerationService {
    /**
     * Unified generation orchestrator
     */
    async executeGeneration(options: Record<string, any> = {}): Promise<Record<string, any>> {
        const {
            user = {},
            modality = 'image',
            task = 'text-to-image',
            prompt = '',
            quality = 'standard',
            mode = 'auto',
            model = null,
            projectId = null,
            params = {}
        } = options;

        const userId = user.id;
        const userTier = (user.plan || user.tier || 'free').toLowerCase();
        const isAdmin = user.role === 'admin' || userTier === 'admin';
        const skipBilling = Boolean(options.skipBilling || user.skipBilling);

        // 1. Validate Tier Limits
        const limitCheck = validateTierLimits(userTier, task, params);
        if (!limitCheck.valid) {
            throw new Error(limitCheck.error);
        }

        // 2. Calculate Required Credits
        const creditsNeeded = calculateTaskCredits(task, { quality, ...params, prompt });

        // 3. Check Credit Balance for Non-Admin
        if (!isAdmin && userId && !skipBilling) {
            const availability = await getCreditAvailability(userId, modality);
            const currentCredits = availability.available || 0;
            if (currentCredits < creditsNeeded) {
                const err: any = new Error(`Insufficient credits. Required: ${creditsNeeded}, Available: ${currentCredits}`);
                err.status = 402;
                err.creditsNeeded = creditsNeeded;
                err.creditsAvailable = currentCredits;
                throw err;
            }
        }

        // 4. Invoke Dynamic Router
        const routerOptions = {
            user: { ...user, tier: userTier },
            modality,
            task,
            prompt,
            quality,
            mode,
            requestedModel: model,
            ...params
        };

        let result = null;
        const startTime = Date.now();

        switch (modality) {
            case 'image':
                result = await callImage(routerOptions);
                break;
            case 'video':
                result = await callVideo(routerOptions);
                break;
            case 'voice':
                result = await callVoice(routerOptions);
                break;
            case 'music':
                result = await (callMusic as any)(routerOptions);
                break;
            case 'sound-effects':
            case 'sfx':
                result = await callSoundEffect(prompt, routerOptions);
                break;
            case 'ambience':
                result = await callAmbience(prompt, routerOptions);
                break;
            case 'foley':
                result = await callFoley(prompt, routerOptions);
                break;
            case 'chat':
            case 'text':
                result = await callAI(prompt, routerOptions);
                break;
            default:
                result = await callImage(routerOptions);
        }

        const latencyMs = Date.now() - startTime;

        let outputUrl = typeof result === 'string'
            ? result
            : result.url || result.imageUrl || result.videoUrl || result.audioUrl || result.modelUrl || '';

        const selectedModel = result.selectedModel || model || 'auto';
        const providerName = result.provider || 'unknown';
        const providerCostUsd = estimateProviderCostUsd(providerName, selectedModel);

        const assetId = `ast_${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`;
        const generationId = `gen_${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`;

        // 5. Ingest Remote Media & Store Asset Record
        if (userId && outputUrl) {
            try {
                // Ingest provider output into persistent storage with SSRF protection
                const ingested = await ingestAsset({
                    urlOrBuffer: outputUrl,
                    userId,
                    projectId,
                    generationId,
                    type: modality,
                    metadata: { prompt, quality, task, provider: providerName, ...params }
                });

                if (ingested?.url) {
                    outputUrl = ingested.url;
                }

                // Initial version entry
                await pool.query(
                    `INSERT INTO asset_versions (id, asset_id, version_num, type, prompt, operation, parameters, url, created_at)
                     VALUES ($1, $2, 1, 'original', $3, 'generation', $4, $5, NOW())`,
                    [
                        `ver_${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`,
                        assetId,
                        prompt,
                        JSON.stringify(params),
                        outputUrl
                    ]
                );
            } catch (err: any) {
                console.warn('⚠️ [GenerationService] Asset persistence error:', err.message);
            }
        }

        // 6. Record Generation Entry
        if (userId) {
            try {
                await pool.query(
                    `INSERT INTO generations (id, user_id, project_id, type, task, provider, model, mode, status, prompt, output_asset_id, credits_reserved, credits_used, provider_cost, latency_ms, metadata, created_at, completed_at)
                     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'completed', $9, $10, $11, $12, $13, $14, $15, NOW(), NOW())`,
                    [
                        generationId,
                        userId,
                        projectId,
                        modality,
                        task,
                        providerName,
                        selectedModel,
                        mode,
                        prompt,
                        outputUrl ? assetId : null,
                        creditsNeeded,
                        isAdmin ? 0 : creditsNeeded,
                        providerCostUsd,
                        latencyMs,
                        JSON.stringify({ quality, ...params })
                    ]
                );
            } catch (err: any) {
                console.warn('⚠️ [GenerationService] Generation record persistence error:', err.message);
            }
        }

        // 7. Atomic Credit Deduction for Non-Admin
        let deductionResult = null;
        if (!isAdmin && userId && creditsNeeded > 0 && !skipBilling) {
            deductionResult = await deductCredits(userId, creditsNeeded, `${modality}_generation`, {
                service: modality,
                model: selectedModel,
                metadata: { generationId, task, provider: providerName }
            });
        }

        return {
            success: true,
            generationId,
            asset: {
                id: assetId,
                type: modality,
                url: outputUrl,
                model: selectedModel,
                provider: providerName,
                metadata: { prompt, quality, ...params }
            },
            result,
            creditsCharged: isAdmin ? 0 : creditsNeeded,
            remainingCredits: (deductionResult as any)?.remainingCredits ?? null,
            latencyMs
        };
    }
}

export const generationService = new GenerationService();
export default generationService;
