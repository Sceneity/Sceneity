/**
 * Usage Service - Provides usage tracking and limit enforcement
 * Used by usageMiddleware.js for checking and recording usage
 */

import pool from '../config/db.js';
import { getTierById } from '../config/pricing.js';

/**
 * Check if a user can perform a specific action based on their tier limits
 * @param {string} userId - User UUID
 * @param {string} action - Action type (e.g., 'chat', 'image', 'video')
 * @param {object} params - Additional parameters
 * @returns {Promise<{allowed: boolean, reason?: string, upgrade?: string, buyCredits?: boolean}>}
 */
export async function canPerformAction(userId: any, action: any, params: Record<string, any> = {}) {
    try {
        // Get user info
        const userRes = await pool.query(
            'SELECT subscription_tier, credits, role FROM users WHERE id = $1',
            [userId]
        );

        if (userRes.rowCount === 0) {
            return { allowed: false, reason: 'User not found' };
        }

        const user = userRes.rows[0];

        // Admin bypass
        if (user.role === 'admin') {
            return { allowed: true };
        }

        const tier = user.subscription_tier || 'free';
        const tierConfig = getTierById(tier);

        if (!tierConfig) {
            return { allowed: true }; // Default allow if tier config not found
        }

        // Check credits
        const creditCost = params.creditCost || 1;
        if (user.credits < creditCost) {
            return {
                allowed: false,
                reason: 'Insufficient credits',
                buyCredits: true
            };
        }

        // Check daily limits from usage_logs
        const limitKey = action;
        const limit = tierConfig.limits?.[limitKey];

        if (limit !== undefined && limit !== -1) {
            const usageRes = await pool.query(
                `SELECT COUNT(*) as count FROM usage_logs
                 WHERE user_id = $1 AND type = $2 AND created_at >= CURRENT_DATE`,
                [userId, action]
            );

            const currentUsage = parseInt(usageRes.rows[0]?.count) || 0;

            if (currentUsage >= limit) {
                return {
                    allowed: false,
                    reason: `Daily ${action} limit reached (${limit})`,
                    upgrade: tier === 'free' ? 'basic' : 'pro'
                };
            }
        }

        return { allowed: true };
    } catch (error) {
        console.error('canPerformAction error:', error);
        return { allowed: true }; // Allow on error to avoid blocking
    }
}

/**
 * Record a usage event
 * @param {string} userId - User UUID
 * @param {string} type - Usage type
 * @param {number} amount - Amount to record
 * @param {object} metadata - Additional metadata
 */
export async function recordUsage(userId: any, type: any, amount = 1, metadata: Record<string, any> = {}) {
    try {
        await pool.query(
            `INSERT INTO usage_logs (user_id, type, credits_used, metadata)
             VALUES ($1, $2, $3, $4)`,
            [userId, type, amount, JSON.stringify(metadata)]
        );
    } catch (error) {
        console.error('recordUsage error:', error);
    }
}

/**
 * Get user's tier information
 * @param {string} userId - User UUID
 * @returns {Promise<{tier: string, role: string, credits: number}>}
 */
export async function getUserTier(userId: any) {
    try {
        const result = await pool.query(
            'SELECT subscription_tier, role, credits FROM users WHERE id = $1',
            [userId]
        );

        if (result.rowCount === 0) {
            return { tier: 'free', role: 'user', credits: 0 };
        }

        const user = result.rows[0];
        return {
            tier: user.subscription_tier || 'free',
            role: user.role || 'user',
            credits: user.credits || 0
        };
    } catch (error) {
        console.error('getUserTier error:', error);
        return { tier: 'free', role: 'user', credits: 0 };
    }
}

export default {
    canPerformAction,
    recordUsage,
    getUserTier
};
