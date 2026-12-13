import { chargeSuccessfulGeneration, isSuccessfulGeneration } from '../../../services/generationBillingService.js';
import { getCreditAvailability } from '../../../services/creditWalletService.js';

export const chargeAudioCredits = async (req: any, res: any, cost: any, reason: any, outcome: any, operationId = null) => {
    const userId = req.user?.id;
    if (!userId || req.user?.role === 'admin' || req.user?.plan === 'admin') {
        return { charged: 0, remainingCredits: null };
    }
    if (!isSuccessfulGeneration(outcome)) {
        return { charged: 0, creditsCharged: 0, remainingCredits: null, skippedReason: 'generation_not_completed' };
    }

    const availability = await getCreditAvailability(userId, 'audio_generation');
    const creditsAvailable = availability.available;
    if (creditsAvailable < cost) {
        res.status(402).json({
            success: false,
            error: 'Insufficient credits',
            creditsNeeded: cost,
            creditsAvailable,
            purchaseUrl: '/pricing'
        });
        return null;
    }

    const deduction = await chargeSuccessfulGeneration({
        req, userId, amount: cost, reason, service: 'audio_generation',
        operationId, outcome, metadata: { audioGeneration: true }
    });
    if (!deduction.success) {
        res.status(402).json({
            success: false,
            error: 'Insufficient credits',
            creditsNeeded: cost,
            purchaseUrl: '/pricing'
        });
        return null;
    }

    return {
        ...deduction,
        charged: deduction.creditsCharged || 0,
        remainingCredits: deduction.remainingCredits
    };
};
