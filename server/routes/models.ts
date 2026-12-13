import express from 'express';
import { MODEL_REGISTRY } from '../providers/registry.js';
import { authenticateToken } from '../middlewares/authMiddleware.js';
import providerHealth from '../providers/health.js';
import { isTierEligible } from '../providers/capabilities.js';

const router = express.Router();

/**
 * GET /api/models
 * Returns available AI models across all modalities, with health status
 * and capability eligibility for the user's tier.
 */
router.get('/', async (req: any, res: any) => {
    // Optional auth: if user is logged in, show tier entitlement
    let userTier = 'free';
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
        try {
            // Best effort decode without failing if guest
            const token = authHeader.split(' ')[1];
            // Decode payload
            const payload = JSON.parse(Buffer.from(token.split('.')[1], 'base64').toString());
            userTier = payload.tier || 'free';
        } catch {
            userTier = 'free';
        }
    }

    const catalog: Record<string, any> = {};

    for (const [modality, models] of Object.entries(MODEL_REGISTRY)) {
        catalog[modality] = Object.values(models).map((m) => {
            const isHealthy = providerHealth.isHealthy(m.provider);
            const eligible = isTierEligible(userTier, modality, m.capability);

            return {
                id: m.id,
                name: m.name,
                provider: m.provider,
                capability: m.capability,
                quality: m.quality,
                qualityLabel: m.quality >= 5 ? 'Cinematic / Premium' : m.quality >= 4 ? 'High Quality' : 'Standard',
                costFactor: m.cost,
                supportedTasks: m.supportedTasks,
                available: isHealthy,
                eligible,
                latencyMs: m.latencyMs
            };
        });
    }

    return res.json({
        success: true,
        userTier,
        models: catalog
    });
});

export default router;
