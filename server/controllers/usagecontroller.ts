/**
 * Usage Controller
 * Handles usage tracking, analytics, and usage_logs table operations
 */

import pool from '../config/db.js';
import { getCache, setCache } from '../config/redis.js';
import { getTierById } from '../config/pricing.js';
import { getCreditWalletSummary, hasPaygServiceAccess } from '../services/creditWalletService.js';


/**
 * Get plan, credit, and pay-as-you-go usage summary for settings.
 */
export const getUsageSummary = async (req: any, res: any) => {
    try {
        const userId = req.user.id;

        const userResult = await pool.query(
            `SELECT id, email, name, subscription_tier, credits, last_credit_reset, next_credit_reset_at,
                    subscription_started_at, subscription_expires_at
             FROM users
             WHERE id = $1`,
            [userId]
        );

        if (!userResult.rowCount) {
            return res.status(404).json({ success: false, error: 'User not found' });
        }

        const user = userResult.rows[0];
        const tier = user.subscription_tier || 'free';
        const tierConfig = getTierById(tier) || {};
        const isFreeTier = tier === 'free';
        const planCredits = Number(tierConfig.monthlyCredits || tierConfig.credits || 0) || 0;
        const dailyCredits = Number(tierConfig.dailyCredits || 0) || 0;
        const weeklyCredits = isFreeTier ? dailyCredits * 7 : 0;

        const [paymentCredits, debitCredits, activityCredits, recentTransactions, dailyActivity] = await Promise.all([
            pool.query(
                `SELECT
                    COALESCE(SUM(CASE
                        WHEN status = 'completed'
                         AND payment_type = 'subscription'
                         AND COALESCE(metadata->>'credits', '') ~ '^[0-9]+(\\.[0-9]+)?$'
                        THEN (metadata->>'credits')::numeric ELSE 0 END), 0) AS subscription_purchased_credits,
                    COALESCE(SUM(CASE
                        WHEN status = 'completed'
                         AND (metadata->>'type' IN ('credits', 'addon', 'custom_credits') OR metadata->>'plan' = 'topup')
                         AND COALESCE(metadata->>'credits', '') ~ '^[0-9]+(\\.[0-9]+)?$'
                        THEN (metadata->>'credits')::numeric ELSE 0 END), 0) AS addon_credits,
                    COALESCE(SUM(CASE
                        WHEN status = 'completed'
                         AND (metadata->>'type' = 'payg' OR metadata->>'plan' LIKE 'payg_%')
                         AND COALESCE(metadata->>'credits', '') ~ '^[0-9]+(\\.[0-9]+)?$'
                        THEN (metadata->>'credits')::numeric ELSE 0 END), 0) AS payg_credits,
                    COALESCE(SUM(CASE
                        WHEN status = 'completed'
                         AND (metadata->>'type' = 'payg' OR metadata->>'plan' LIKE 'payg_%')
                         AND (metadata->>'service' = 'image_generation' OR metadata->>'plan' LIKE '%img%' OR metadata->>'plan' LIKE '%image%')
                         AND COALESCE(metadata->>'credits', '') ~ '^[0-9]+(\\.[0-9]+)?$'
                        THEN (metadata->>'credits')::numeric ELSE 0 END), 0) AS payg_image_credits,
                    COALESCE(SUM(CASE
                        WHEN status = 'completed'
                         AND (metadata->>'type' = 'payg' OR metadata->>'plan' LIKE 'payg_%')
                         AND (metadata->>'service' = 'video_generation' OR metadata->>'plan' LIKE '%vid%' OR metadata->>'plan' LIKE '%video%')
                         AND COALESCE(metadata->>'credits', '') ~ '^[0-9]+(\\.[0-9]+)?$'
                        THEN (metadata->>'credits')::numeric ELSE 0 END), 0) AS payg_video_credits,
                    COALESCE(SUM(CASE
                        WHEN status = 'completed'
                         AND (metadata->>'type' = 'payg' OR metadata->>'plan' LIKE 'payg_%')
                         AND (metadata->>'service' = 'audio_generation' OR metadata->>'plan' LIKE '%aud%' OR metadata->>'plan' LIKE '%audio%')
                         AND COALESCE(metadata->>'credits', '') ~ '^[0-9]+(\\.[0-9]+)?$'
                        THEN (metadata->>'credits')::numeric ELSE 0 END), 0) AS payg_audio_credits,
                    COALESCE(SUM(CASE
                        WHEN status = 'completed'
                         AND (metadata->>'type' = 'payg' OR metadata->>'plan' LIKE 'payg_%')
                         AND (metadata->>'service' IN ('chat_standard', 'chat_premium') OR metadata->>'plan' LIKE '%chat%')
                         AND COALESCE(metadata->>'credits', '') ~ '^[0-9]+(\\.[0-9]+)?$'
                        THEN (metadata->>'credits')::numeric ELSE 0 END), 0) AS payg_chat_credits,
                    COUNT(*) FILTER (WHERE status = 'completed' AND (metadata->>'type' = 'payg' OR metadata->>'plan' LIKE 'payg_%')) AS payg_purchases
                 FROM payments
                 WHERE user_id = $1`,
                [userId]
            ),
            pool.query(
                `SELECT COALESCE(SUM(ABS(amount)), 0) AS debited_credits
                 FROM credit_transactions
                 WHERE user_id = $1 AND (type = 'debit' OR amount < 0)`,
                [userId]
            ),
            pool.query(
                `SELECT
                    COALESCE(SUM(credits_used), 0) AS total_activity_credits,
                    COALESCE(SUM(credits_used) FILTER (WHERE created_at >= NOW() - INTERVAL '30 days'), 0) AS credits_30d,
                    COALESCE(SUM(credits_used) FILTER (WHERE LOWER(model) LIKE '%image%' OR LOWER(model) LIKE '%imagen%' OR LOWER(model) LIKE '%flux%' OR LOWER(model) LIKE '%sdxl%' OR LOWER(model) LIKE '%art%'), 0) AS used_image_credits,
                    COALESCE(SUM(credits_used) FILTER (WHERE LOWER(model) LIKE '%video%' OR LOWER(model) LIKE '%veo%' OR LOWER(model) LIKE '%kling%' OR LOWER(model) LIKE '%wan%'), 0) AS used_video_credits,
                    COALESCE(SUM(credits_used) FILTER (WHERE LOWER(model) LIKE '%audio%' OR LOWER(model) LIKE '%music%' OR LOWER(model) LIKE '%tts%' OR LOWER(model) LIKE '%voice%' OR LOWER(model) LIKE '%sound%'), 0) AS used_audio_credits,
                    COALESCE(SUM(credits_used) FILTER (WHERE LOWER(model) NOT LIKE '%image%' AND LOWER(model) NOT LIKE '%imagen%' AND LOWER(model) NOT LIKE '%flux%' AND LOWER(model) NOT LIKE '%sdxl%' AND LOWER(model) NOT LIKE '%art%' AND LOWER(model) NOT LIKE '%video%' AND LOWER(model) NOT LIKE '%veo%' AND LOWER(model) NOT LIKE '%kling%' AND LOWER(model) NOT LIKE '%wan%' AND LOWER(model) NOT LIKE '%audio%' AND LOWER(model) NOT LIKE '%music%' AND LOWER(model) NOT LIKE '%tts%' AND LOWER(model) NOT LIKE '%voice%' AND LOWER(model) NOT LIKE '%sound%'), 0) AS used_chat_credits,
                    COUNT(*) AS total_requests,
                    COUNT(*) FILTER (WHERE created_at >= NOW() - INTERVAL '30 days') AS requests_30d
                 FROM usage_logs
                 WHERE user_id = $1`,
                [userId]
            ),
            pool.query(
                `SELECT id, amount, type, reason, created_at
                 FROM credit_transactions
                 WHERE user_id = $1
                 ORDER BY created_at DESC
                 LIMIT 12`,
                [userId]
            ),
            pool.query(
                `SELECT DATE(created_at) AS date,
                        COUNT(*) AS requests,
                        COALESCE(SUM(credits_used), 0) AS credits
                 FROM usage_logs
                 WHERE user_id = $1 AND created_at >= NOW() - INTERVAL '14 days'
                 GROUP BY DATE(created_at)
                 ORDER BY date ASC`,
                [userId]
            )
        ]);

        const paymentRow = paymentCredits.rows[0] || {};
        const activityRow = activityCredits.rows[0] || {};
        const debitRow = debitCredits.rows[0] || {};
        const walletSummary = await getCreditWalletSummary(userId);
        const hasAddonWallet = walletSummary.buckets.some((bucket) => bucket.source === 'addon');
        const hasPaygWallet = walletSummary.buckets.some((bucket) => bucket.source === 'payg');
        const addonWallet = walletSummary.bySource.addon || {};
        const paygWallet = walletSummary.bySource.payg || {};
        const addonCredits = hasAddonWallet ? Number(addonWallet.granted || 0) : Number(paymentRow.addon_credits || 0);
        const paygCredits = hasPaygWallet ? Number(paygWallet.granted || 0) : Number(paymentRow.payg_credits || 0);
        const purchasedCredits = addonCredits + paygCredits;
        const ledgerUsedCredits = Number(debitRow.debited_credits || 0);
        const activityUsedCredits = Number(activityRow.total_activity_credits || 0);
        const currentBalance = Number(user.credits || 0);
        const paygBucket = (service: any) => walletSummary.buckets.find((bucket) => bucket.source === 'payg' && bucket.service === service) || null;
        const paygMetric = (service: any, legacyPurchased: any, legacyUsed: any) => {
            const bucket = paygBucket(service);
            return bucket
                ? { purchased: bucket.granted, used: bucket.used, remaining: bucket.remaining }
                : { purchased: Number(legacyPurchased || 0), used: Number(legacyUsed || 0), remaining: Math.max(0, Number(legacyPurchased || 0) - Number(legacyUsed || 0)) };
        };
        const premiumApiAccess = await hasPaygServiceAccess(userId, 'chat_premium', 1);

        res.json({
            success: true,
            summary: {
                plan: {
                    id: tier,
                    name: tierConfig.name || tier,
                    price: tierConfig.price || 0,
                    allowanceCredits: isFreeTier ? dailyCredits : planCredits,
                    planCredits,
                    dailyCredits,
                    weeklyCredits,
                    startedAt: user.subscription_started_at || null,
                    expiresAt: user.subscription_expires_at || null,
                    nextCreditReset: user.next_credit_reset_at || null,
                    lastCreditReset: user.last_credit_reset || null
                },
                credits: {
                    currentBalance,
                    planCredits: isFreeTier ? dailyCredits : planCredits,
                    monthlyPlanCredits: planCredits,
                    dailyCredits,
                    weeklyCredits,
                    addonCredits,
                    paygCredits,
                    purchasedCredits,
                    ledgerUsedCredits,
                    activityUsedCredits,
                    usedCredits: ledgerUsedCredits || activityUsedCredits,
                    estimatedTotalAvailable: (isFreeTier ? dailyCredits : planCredits) + purchasedCredits
                },
                creditWallet: walletSummary,
                premiumApiAccess: {
                    enabled: premiumApiAccess || ['pro', 'power', 'admin'].includes(tier),
                    remainingCredits: paygBucket('chat_premium')?.remaining || 0
                },
                payAsYouGo: {
                    creditsPurchased: paygCredits,
                    purchases: Number(paymentRow.payg_purchases || 0),
                    enabled: true,
                    breakdown: {
                        image: paygMetric('image_generation', paymentRow.payg_image_credits, activityRow.used_image_credits),
                        video: paygMetric('video_generation', paymentRow.payg_video_credits, activityRow.used_video_credits),
                        audio: paygMetric('audio_generation', paymentRow.payg_audio_credits, activityRow.used_audio_credits),
                        chat: paygMetric('chat_premium', paymentRow.payg_chat_credits, activityRow.used_chat_credits)
                    }
                },
                activity: {
                    totalCredits: activityUsedCredits,
                    credits30d: Number(activityRow.credits_30d || 0),
                    totalRequests: Number(activityRow.total_requests || 0),
                    requests30d: Number(activityRow.requests_30d || 0),
                    daily: dailyActivity.rows
                },
                recentTransactions: recentTransactions.rows
            }
        });
    } catch (err) {
        console.error('Get Usage Summary Error:', err);
        res.status(500).json({ success: false, error: 'Failed to fetch usage summary' });
    }
};
/**
 * Get user's daily usage statistics
 */
export const getDailyUsage = async (req: any, res: any) => {
    try {
        const userId = req.user.id;
        const today = new Date().toISOString().split('T')[0];

        const result = await pool.query(
            `SELECT date, chat_count, image_count, tokens_used, credits_used
             FROM usage
             WHERE user_id = $1 AND date = $2`,
            [userId, today]
        );

        if (result.rowCount === 0) {
            return res.json({
                date: today,
                chat_count: 0,
                image_count: 0,
                tokens_used: 0,
                credits_used: 0
            });
        }

        res.json(result.rows[0]);
    } catch (err) {
        console.error('Get Daily Usage Error:', err);
        res.status(500).json({ error: 'Failed to fetch usage data' });
    }
};

/**
 * Get user's usage history (last 30 days)
 */
export const getUsageHistory = async (req: any, res: any) => {
    try {
        const userId = req.user.id;
        const { days = 30 } = req.query;

        const result = await pool.query(
            `SELECT date, chat_count, image_count, tokens_used, credits_used
             FROM usage
             WHERE user_id = $1 AND date >= CURRENT_DATE - INTERVAL '1 day' * $2
             ORDER BY date DESC`,
            [userId, parseInt(days)]
        );

        // Calculate totals
        const totals = result.rows.reduce((acc, row) => ({
            totalChats: acc.totalChats + row.chat_count,
            totalImages: acc.totalImages + row.image_count,
            totalTokens: acc.totalTokens + row.tokens_used,
            totalCredits: acc.totalCredits + row.credits_used
        }), { totalChats: 0, totalImages: 0, totalTokens: 0, totalCredits: 0 });

        res.json({
            history: result.rows,
            totals,
            days: parseInt(days)
        });
    } catch (err) {
        console.error('Get Usage History Error:', err);
        res.status(500).json({ error: 'Failed to fetch usage history' });
    }
};

/**
 * Log usage event (internal use)
 */
export const logUsage = async (req: any, res: any) => {
    try {
        const userId = req.user?.id;
        const { type, model, creditsUsed = 0, metadata = {} } = req.body;

        if (!type) {
            return res.status(400).json({ error: 'Usage type is required' });
        }

        const result = await pool.query(
            `INSERT INTO usage_logs (user_id, type, model, credits_used, metadata)
             VALUES ($1, $2, $3, $4, $5)
             RETURNING id, created_at`,
            [userId, type, model || null, creditsUsed, metadata]
        );

        res.json({
            message: 'Usage logged',
            log: result.rows[0]
        });
    } catch (err) {
        console.error('Log Usage Error:', err);
        res.status(500).json({ error: 'Failed to log usage' });
    }
};

/**
 * Get detailed usage logs
 */
export const getUsageLogs = async (req: any, res: any) => {
    try {
        const userId = req.user.id;
        const { limit = 50, offset = 0, type, startDate, endDate } = req.query;

        let query = `
            SELECT id, type, model, credits_used, metadata, created_at
            FROM usage_logs
            WHERE user_id = $1
        `;
        const values = [userId];
        let paramIndex = 2;

        if (type) {
            query += ` AND type = $${paramIndex++}`;
            values.push(type);
        }

        if (startDate) {
            query += ` AND created_at >= $${paramIndex++}`;
            values.push(new Date(startDate));
        }

        if (endDate) {
            query += ` AND created_at <= $${paramIndex++}`;
            values.push(new Date(endDate));
        }

        query += ` ORDER BY created_at DESC LIMIT $${paramIndex++} OFFSET $${paramIndex++}`;
        values.push(parseInt(limit), parseInt(offset));

        const result = await pool.query(query, values);

        res.json({ logs: result.rows });
    } catch (err) {
        console.error('Get Usage Logs Error:', err);
        res.status(500).json({ error: 'Failed to fetch usage logs' });
    }
};

/**
 * Get usage statistics breakdown
 */
export const getUsageStats = async (req: any, res: any) => {
    try {
        const userId = req.user.id;
        const cacheKey = `usage:stats:${userId}`;

        // Try to get from Redis
        const cachedData = await getCache(cacheKey);
        if (cachedData) {
            return res.json({ ...cachedData, fromCache: true });
        }

        // Get breakdown by type
        const byTypeResult = await pool.query(`
            SELECT type, COUNT(*) as count, SUM(credits_used) as total_credits
            FROM usage_logs
            WHERE user_id = $1 AND created_at > NOW() - INTERVAL '30 days'
            GROUP BY type
            ORDER BY count DESC
        `, [userId]);

        // Get breakdown by model
        const byModelResult = await pool.query(`
            SELECT model, COUNT(*) as count, SUM(credits_used) as total_credits
            FROM usage_logs
            WHERE user_id = $1 AND created_at > NOW() - INTERVAL '30 days' AND model IS NOT NULL
            GROUP BY model
            ORDER BY total_credits DESC
        `, [userId]);

        // Get breakdown by category (Language, Visual, Tasks)
        const byCategoryResult = await pool.query(`
            SELECT 
                CASE 
                    WHEN type IN ('chat', 'text', 'tokens') THEN 'Language'
                    WHEN type IN ('image', 'generation', 'upscale') THEN 'Visual'
                    WHEN type IN ('agent', 'task', 'step') THEN 'Automation'
                    ELSE 'Other'
                END as category,
                COUNT(*) as count, 
                SUM(credits_used) as total_credits
            FROM usage_logs
            WHERE user_id = $1 AND created_at > NOW() - INTERVAL '30 days'
            GROUP BY category
            ORDER BY total_credits DESC
        `, [userId]);

        // Get daily trend for last 14 days
        const dailyTrendResult = await pool.query(`
            SELECT DATE(created_at) as date, COUNT(*) as count, SUM(credits_used) as credits
            FROM usage_logs
            WHERE user_id = $1 AND created_at > NOW() - INTERVAL '14 days'
            GROUP BY DATE(created_at)
            ORDER BY date ASC
        `, [userId]);

        // Calculate estimated "Saved Time" (Roughly 10 mins per automation task, 2 mins per chat, 5 mins per image)
        const totalActions = byTypeResult.rows.reduce((sum, r) => sum + parseInt(r.count), 0);
        const savedTimeMinutes = byCategoryResult.rows.reduce((sum, r) => {
            if (r.category === 'Language') return sum + (r.count * 2);
            if (r.category === 'Visual') return sum + (r.count * 5);
            if (r.category === 'Automation') return sum + (r.count * 15);
            return sum + (r.count * 1);
        }, 0);

        const responseData = {
            byType: byTypeResult.rows,
            byModel: byModelResult.rows,
            byCategory: byCategoryResult.rows,
            dailyTrend: dailyTrendResult.rows,
            estimatedSavings: {
                timeMinutes: savedTimeMinutes,
                actions: totalActions
            }
        };

        // Store in Redis for 10 minutes
        await setCache(cacheKey, responseData, 600);

        res.json(responseData);
    } catch (err) {
        console.error('Get Usage Stats Error:', err);
        res.status(500).json({ error: 'Failed to fetch usage stats' });
    }
};

/**
 * Get all users' usage (admin only)
 */
export const getAllUsersUsage = async (req: any, res: any) => {
    try {
        const { limit = 50, offset = 0 } = req.query;

        // Get aggregated usage per user
        const result = await pool.query(`
            SELECT u.id, u.email, u.name, u.subscription_tier,
                   COALESCE(SUM(ul.credits_used), 0) as total_credits_used,
                   COUNT(ul.id) as total_actions
            FROM users u
            LEFT JOIN usage_logs ul ON u.id = ul.user_id AND ul.created_at > NOW() - INTERVAL '30 days'
            GROUP BY u.id, u.email, u.name, u.subscription_tier
            ORDER BY total_credits_used DESC
            LIMIT $1 OFFSET $2
        `, [parseInt(limit), parseInt(offset)]);

        // Get overall stats
        const statsResult = await pool.query(`
            SELECT 
                COUNT(DISTINCT user_id) as active_users,
                SUM(credits_used) as total_credits,
                COUNT(*) as total_actions
            FROM usage_logs
            WHERE created_at > NOW() - INTERVAL '30 days'
        `);

        res.json({
            users: result.rows,
            overallStats: statsResult.rows[0]
        });
    } catch (err) {
        console.error('Get All Users Usage Error:', err);
        res.status(500).json({ error: 'Failed to fetch usage data' });
    }
};

/**
 * Get guest usage statistics
 */
export const getGuestUsage = async (req: any, res: any) => {
    try {
        const { limit = 50 } = req.query;

        const result = await pool.query(`
            SELECT guest_id, date, count, last_seen, ip_address, created_at
            FROM guest_usage
            ORDER BY last_seen DESC
            LIMIT $1
        `, [parseInt(limit)]);

        // Get totals
        const statsResult = await pool.query(`
            SELECT 
                COUNT(DISTINCT guest_id) as unique_guests,
                SUM(count) as total_requests
            FROM guest_usage
            WHERE date >= CURRENT_DATE - INTERVAL '7 days'
        `);

        res.json({
            guestUsage: result.rows,
            stats: statsResult.rows[0]
        });
    } catch (err) {
        console.error('Get Guest Usage Error:', err);
        res.status(500).json({ error: 'Failed to fetch guest usage' });
    }
};

export default {
    getUsageSummary,
    getDailyUsage,
    getUsageHistory,
    logUsage,
    getUsageLogs,
    getUsageStats,
    getAllUsersUsage,
    getGuestUsage
};



