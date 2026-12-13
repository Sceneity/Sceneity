/**
 * Pricing Middleware - Check user access to features based on tier
 * Used to gate API access, models, and tools
 */

import { canUseModel, hasAccess, getTierById, getRequiredTier, getModelCost } from '../config/pricing.js';
import pool from '../config/db.js';
import {
    consumeCredits,
    getCreditAvailability,
    hasPremiumApiAccess,
    inferCreditService
} from '../services/creditWalletService.js';

/**
 * Check if user can access a specific model
 */
export async function checkModelAccess(req: any, res: any, next: any) {
    const { model, provider } = req.body;
    const modelId = model || provider;

    if (!modelId) {
        return next(); // No model specified, use default
    }

    const userTier = req.user?.plan || 'free';

    // Admin has full access
    if (req.user?.role === 'admin' || userTier === 'admin') {
        return next();
    }

    if (!canUseModel(userTier, modelId)) {
        const requiredTier = getRequiredTier(modelId);
        const premiumCost = getModelCost(modelId) || 1;
        const paygAccess = req.user?.id
            ? await hasPremiumApiAccess(req.user.id, modelId, premiumCost)
            : false;
        if (paygAccess) {
            req.modelCost = premiumCost;
            req.creditService = 'chat_premium';
            req.paygAccess = true;
            return next();
        }
        return res.status(403).json({
            success: false,
            error: `Model '${modelId}' requires ${requiredTier} tier or higher`,
            requiredTier,
            currentTier: userTier,
            upgradeUrl: '/pricing'
        });
    }

    // Add model cost to request for credit deduction
    req.modelCost = getModelCost(modelId);
    next();
}

/**
 * Check if user has enough credits
 */
export function checkCredits(creditsNeeded = 1) {
    return async (req: any, res: any, next: any) => {
        const userId = req.user?.id;

        if (!userId) {
            return res.status(401).json({ success: false, error: 'Unauthorized' });
        }

        // Admin has unlimited credits
        if (req.user?.role === 'admin' || req.user?.plan === 'admin') {
            return next();
        }

        try {
            const service = inferCreditService(`${req.baseUrl || ''}:${req.path || ''}`, req.creditService);
            const availability = await getCreditAvailability(userId, service);
            const credits = availability.available || 0;

            if (credits < creditsNeeded) {
                return res.status(402).json({
                    success: false,
                    error: 'Insufficient credits',
                    creditsNeeded,
                    creditsAvailable: credits,
                    purchaseUrl: '/pricing'
                });
            }

            req.userCredits = credits;
            req.creditsToDeduct = creditsNeeded;
            req.creditService = service;
            next();
        } catch (error) {
            console.error('Credit check error:', error);
            res.status(500).json({ success: false, error: 'Credit check failed' });
        }
    };
}

/**
 * Deduct credits after successful action
 */
export async function deductCredits(userId: any, amount: any, reason = 'api_call', options: Record<string, any> = {}) {
    const client = await pool.connect();
    try {
        await client.query('BEGIN');
        const result = await consumeCredits(client, {
            userId,
            amount,
            reason,
            service: options.service,
            model: options.model,
            metadata: options.metadata || {},
            idempotencyKey: options.operationId || options.idempotencyKey || null
        });

        if (!result.success) {
            await client.query('ROLLBACK');
            return result;
        }

        await client.query('COMMIT');
        return result;
    } catch (error: any) {
        await client.query('ROLLBACK').catch(() => {});
        console.error('Credit deduction error:', error);
        return { success: false, error: error.message };
    } finally {
        client.release();
    }
}

/**
 * Check tier-based feature access
 */
export function requireTier(requiredTier: any) {
    return (req: any, res: any, next: any) => {
        const userTier = req.user?.plan || 'free';

        if (!hasAccess(userTier, requiredTier)) {
            return res.status(403).json({
                success: false,
                error: `This feature requires ${requiredTier} tier or higher`,
                requiredTier,
                currentTier: userTier,
                upgradeUrl: '/pricing'
            });
        }

        next();
    };
}

/**
 * Check daily limits
 */
export async function checkDailyLimit(limitType: any) {
    return async (req: any, res: any, next: any) => {
        const userId = req.user?.id;
        const userTier = req.user?.plan || 'free';

        // Admin has no limits
        if (userTier === 'admin') {
            return next();
        }

        const tierConfig = getTierById(userTier);
        const limit = tierConfig.limits[limitType];

        // Unlimited
        if (limit === -1) {
            return next();
        }

        try {
            // Get today's usage
            const result = await pool.query(
                `SELECT COUNT(*) as count FROM usage_logs
                WHERE user_id = $1 
                AND type = $2 
                AND created_at >= CURRENT_DATE`,
                [userId, limitType]
            );

            const usage = parseInt(result.rows[0]?.count) || 0;

            if (usage >= limit) {
                return res.status(429).json({
                    success: false,
                    error: `Daily ${limitType} limit reached`,
                    limit,
                    usage,
                    resetsAt: 'midnight UTC',
                    upgradeUrl: '/pricing'
                });
            }

            req.dailyUsage = { [limitType]: usage };
            next();
        } catch (error) {
            console.error('Daily limit check error:', error);
            next(); // Don't block on error, just log
        }
    };
}

/**
 * Log usage for daily limits
 */
export async function logUsage(userId: any, type: any, metadata: Record<string, any> = {}) {
    try {
        await pool.query(
            `INSERT INTO usage_logs (user_id, type, metadata)
            VALUES ($1, $2, $3)`,
            [userId, type, JSON.stringify(metadata)]
        );
    } catch (error) {
        console.error('Usage logging error:', error);
        // Don't throw, just log
    }
}

/**
 * Get user's current usage stats
 */
export async function getUserUsage(userId: any) {
    try {
        const result = await pool.query(
            `SELECT type, COUNT(*) as count
            FROM usage_logs
            WHERE user_id = $1 AND created_at >= CURRENT_DATE
            GROUP BY type`,
            [userId]
        );

        const usage: Record<string, any> = {};
        result.rows.forEach(row => {
            usage[row.type] = parseInt(row.count);
        });

        return usage;
    } catch (error) {
        console.error('Get usage error:', error);
        return {};
    }
}

export default {
    checkModelAccess,
    checkCredits,
    deductCredits,
    requireTier,
    checkDailyLimit,
    logUsage,
    getUserUsage
};
