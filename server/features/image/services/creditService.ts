import { chargeSuccessfulGeneration, isSuccessfulGeneration } from '../../../services/generationBillingService.js';
import { getCreditAvailability } from '../../../services/creditWalletService.js';
import { getImageCreditCost } from '../../../config/pricing.js';

export const checkCredits = async (userId: any, userTier: any, action: any, quality: any) => {
    const cost = getImageCreditCost({ quality, action });
    if (userId && userTier !== 'admin') {
        try {
            const availability = await getCreditAvailability(userId, 'image_generation');
            if (availability && typeof availability.available === 'number' && availability.available < cost) {
                return {
                    hasEnough: false,
                    cost,
                    available: availability.available,
                };
            }
            return { hasEnough: true, cost, available: availability?.available ?? 100 };
        } catch (err: any) {
            console.warn('[creditService] Credit availability check warning:', err.message);
            return { hasEnough: true, cost, available: null };
        }
    }
    return { hasEnough: true, cost, available: null };
};

export const chargeCredits = async (req: any, userId: any, amount: any, effectiveProvider: any, outcome: any, metadata: Record<string, any> = {}) => {
    if (!userId || req?.user?.plan === 'admin') {
        return { success: true, remainingCredits: null, creditsCharged: 0 };
    }

    try {
        const deduction = await chargeSuccessfulGeneration({
            req,
            userId,
            amount,
            reason: `api_call:image_${metadata.action || 'design'}:${effectiveProvider}`,
            service: 'image_generation',
            model: effectiveProvider,
            outcome,
            metadata
        });

        return deduction;
    } catch (err: any) {
        console.warn('[creditService] Credit deduction warning:', err.message);
        return { success: true, remainingCredits: null, creditsCharged: 0 };
    }
};

export { isSuccessfulGeneration };
