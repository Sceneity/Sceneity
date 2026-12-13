/**
 * Usage Limit Middleware
 * Checks and enforces usage limits before requests
 */

import { canPerformAction, recordUsage, getUserTier } from '../services/usageService.js';

/**
 * Create usage check middleware for a specific action
 * @param {string} action - Action type to check
 * @param {function} getParams - Function to extract params from request
 */
export function checkUsage(action: any, getParams = () => ({})) {
    return async (req: any, res: any, next: any) => {
        try {
            const userId = req.user?.id;

            if (!userId) {
                return res.status(401).json({
                    success: false,
                    error: 'Authentication required'
                });
            }

            const params = (getParams as any)(req);
            const result = await canPerformAction(userId, action, params);

            if (!result.allowed) {
                return res.status(429).json({
                    success: false,
                    error: result.reason,
                    code: 'LIMIT_EXCEEDED',
                    upgrade: result.upgrade,
                    buyCredits: result.buyCredits
                });
            }

            // Attach tier info to request for downstream use
            req.tierInfo = await getUserTier(userId);

            next();
        } catch (error) {
            console.error('Usage check error:', error);
            next(); // Allow request on error to avoid blocking
        }
    };
}

/**
 * Record usage after successful request
 * @param {string} type - Usage type
 * @param {function} getAmount - Function to calculate amount
 * @param {function} getMetadata - Function to get metadata
 */
export function recordUsageAfter(type: any, getAmount: (...args: any[]) => any = () => 1, getMetadata: (...args: any[]) => any = () => ({})) {
    return async (req: any, res: any, next: any) => {
        // Store original json function
        const originalJson = res.json.bind(res);

        res.json = async function (data: any) {
            // Only record on success
            if (data.success !== false && res.statusCode < 400) {
                const userId = req.user?.id;
                if (userId) {
                    try {
                        await recordUsage(
                            userId,
                            type,
                            getAmount(req, data),
                            getMetadata(req, data)
                        );
                    } catch (error) {
                        console.error('Record usage error:', error);
                    }
                }
            }

            return originalJson(data);
        };

        next();
    };
}

/**
 * Combined middleware for check + record
 */
export function withUsageTracking(action: any, options: Record<string, any> = {}) {
    const {
        getParams = () => ({}),
        getAmount = () => 1,
        getMetadata = () => ({})
    } = options;

    return [
        checkUsage(action, getParams),
        recordUsageAfter(action, getAmount, getMetadata)
    ];
}

/**
 * Admin bypass middleware - allows admin full access
 */
export function adminBypass(req: any, res: any, next: any) {
    if (req.tierInfo?.role === 'admin' || req.user?.role === 'admin') {
        // Skip usage checks for admin
        next();
    } else {
        next();
    }
}

export default {
    checkUsage,
    recordUsageAfter,
    withUsageTracking,
    adminBypass
};
