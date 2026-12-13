import { chargeSuccessfulGeneration, isSuccessfulGeneration } from '../../../services/generationBillingService.js';
import { getCreditAvailability, hasPaygServiceAccess } from '../../../services/creditWalletService.js';
import { getVideoCreditCost, canUseModel, getTierById } from '../../../config/pricing.js';
import pool from '../../../config/db.js';

export const checkVideoAccessAndCredits = async (userId: any, userTier: any, effectiveProvider: any, duration: any, quality: any, action = 'generate') => {
    const cost = action === 'edit' ? 10 : getVideoCreditCost({ duration, quality });
    const paygVideoAccess = Boolean(userId && userTier !== 'admin' && await hasPaygServiceAccess(userId, 'video_generation', cost));
    const tierConfig = getTierById(userTier);

    if (userTier !== 'admin' && !paygVideoAccess && !canUseModel(userTier, effectiveProvider)) {
        return { allowed: false, error: `Your ${tierConfig.name} plan does not include access to ${effectiveProvider}. Please upgrade.` };
    }

    if (action === 'generate') {
        const resMap: Record<string, number> = { '480': 480, '720': 720, '1080': 1080, '2k': 1440, '4k': 2160, 'standard': 720, 'high': 1080 };
        const requestedRes = resMap[quality?.toString().toLowerCase()] || 480;
        const maxRes = tierConfig.limits?.maxVideoResolution || 480;

        if (userTier !== 'admin' && requestedRes > maxRes) {
            return { allowed: false, error: `Your ${tierConfig.name} plan supports up to ${maxRes}p resolution. Please upgrade to generate ${quality} video.` };
        }
    }

    if (userId && userTier !== 'admin') {
        if (action === 'generate') {
            const quota = tierConfig.limits?.videosPerMonth || 0;
            if (!paygVideoAccess && quota > 0 && quota !== -1) {
                const countRes = await pool.query(
                    `SELECT COUNT(*) FROM video_generations WHERE user_id = $1 AND EXTRACT(MONTH FROM created_at) = EXTRACT(MONTH FROM CURRENT_DATE) AND EXTRACT(YEAR FROM created_at) = EXTRACT(YEAR FROM CURRENT_DATE)`,
                    [userId]
                );
                const generatedCount = parseInt(countRes.rows[0].count) || 0;
                if (generatedCount >= quota) {
                    return { allowed: false, error: `You have reached your monthly limit of ${quota} videos on the ${tierConfig.name} plan. Please upgrade for more access.`, purchaseUrl: '/pricing' };
                }
            }
        }

        const availability = await getCreditAvailability(userId, 'video_generation');
        if (availability.available < cost) {
            return { allowed: false, error: 'Insufficient credits', creditsNeeded: cost, creditsAvailable: availability.available, purchaseUrl: '/pricing' };
        }

        return { allowed: true, cost, available: availability.available };
    }

    return { allowed: true, cost, available: null };
};

export const chargeVideoCredits = async (req: any, userId: any, amount: any, effectiveProvider: any, outcome: any, metadata: any) => {
    if (!userId || req.user?.plan === 'admin') {
        return { success: true, remainingCredits: null, creditsCharged: 0 };
    }

    const deduction = await chargeSuccessfulGeneration({
        req, userId, amount,
        reason: `video_${metadata.action}: ${effectiveProvider}`,
        service: 'video_generation', model: effectiveProvider, operationId: metadata.operationId,
        outcome, metadata
    });

    return deduction;
};

export { isSuccessfulGeneration };
