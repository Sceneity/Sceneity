import fs from 'fs';
import path from 'path';
import pool from '../../config/db.js';
import {
    API_MODELS,
    PRICING_TIERS,
    CREDIT_PACKAGES,
    PAYG_SERVICES,
    CREDIT_ADDONS
} from '../../config/pricing.js';

const formatBytesHelper = (bytes = 0) => {
    const b = Number(bytes) || 0;
    if (b >= 1024 ** 3) return `${(b / (1024 ** 3)).toFixed(1)} GB`;
    if (b >= 1024 ** 2) return `${(b / (1024 ** 2)).toFixed(1)} MB`;
    if (b >= 1024) return `${(b / 1024).toFixed(1)} KB`;
    return `${b} B`;
};

const asNumber = (value: any, fallback = 0) => {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : fallback;
};

const normalizeBillingCurrency = (value: any) => {
    const currency = String(value || '').trim().toUpperCase();
    return /^[A-Z]{3}$/.test(currency) ? currency : '';
};

const BILLING_SOURCE_SQL = `CASE
    WHEN LOWER(COALESCE(p.metadata->>'type', '')) = 'payg'
      OR LOWER(COALESCE(p.metadata->>'plan', '')) LIKE 'payg_%'
      OR (p.metadata->>'service' IS NOT NULL AND p.payment_type = 'credits') THEN 'payg'
    WHEN LOWER(COALESCE(p.metadata->>'type', '')) IN ('addon', 'credits', 'custom_credits')
      OR LOWER(COALESCE(p.metadata->>'plan', '')) = 'topup'
      OR LOWER(COALESCE(p.metadata->>'plan', '')) LIKE 'addon_%'
      OR LOWER(COALESCE(p.payment_type, '')) IN ('addon', 'credits') THEN 'addon'
    WHEN LOWER(COALESCE(p.payment_type, '')) = 'subscription' THEN 'subscription'
    ELSE LOWER(COALESCE(p.payment_type, 'payment'))
END`;

const getPlanConfig = (plan: any) => {
    const planId = String(plan || 'free').replace('_yearly', '').toLowerCase();
    return Object.values(PRICING_TIERS).find((item) => item.id === planId) || null;
};

const getAdminAssetUrl = (req: any, value: any) => {
    const assetUrl = String(value || '').trim();
    if (!assetUrl || /^(data:|blob:|https?:\/\/)/i.test(assetUrl)) return assetUrl;

    const host = typeof req.get === 'function'
        ? req.get('host')
        : `localhost:${process.env.PORT || 8000}`;
    const origin = String(
        process.env.PUBLIC_SERVER_URL || `${req.protocol || 'http'}://${host}`
    ).replace(/\/$/, '');

    return `${origin}/${assetUrl.replace(/^\/+/, '')}`;
};

const emptyRows = { rows: [] };
const one = (rows: any, fallback: Record<string, any> = {}) => rows?.[0] || fallback;

const safeQuery = async (query: any, params: any[] = [], fallback = emptyRows) => {
    try {
        return await pool.query(query, params);
    } catch (err: any) {
        if (['22P02', '42P01', '42703', '42883'].includes(err.code)) {
            return fallback;
        }
        throw err;
    }
};

/**
 * Get all users with aggregated usage stats
 */
export const getAllUsers = async (req: any, res: any) => {
    try {
        const result = await pool.query(
            `SELECT u.id, u.email, u.name, u.role, u.subscription_tier as plan, u.credits,
            u.email_verified, u.last_login, u.daily_credits_used, u.daily_images_used,
            u.daily_messages_used, u.total_credits_used, u.total_actions, u.deleted_at,
            u.created_at, u.updated_at,
            (SELECT COUNT(*) FROM chats WHERE user_id = u.id) as total_chats,
            (SELECT COUNT(*) FROM video_render_jobs WHERE user_id = u.id) as total_videos,
            (SELECT COUNT(*) FROM usage_logs WHERE user_id = u.id AND type = 'image') as total_images
            FROM users u
            ORDER BY u.created_at DESC`
        );
        res.json({ users: result.rows });
    } catch (err) {
        console.error('Admin Get Users Error:', err);
        res.status(500).json({ error: 'Failed to fetch users' });
    }
};

/**
 * Get one user with recent activity
 */
export const getUserDetails = async (req: any, res: any) => {
    try {
        const { userId } = req.params;

        const userResult = await pool.query(
            `SELECT id, email, name, role, subscription_tier as plan, credits,
             free_images_remaining, email_verified, last_login, daily_credits_used,
             daily_images_used, daily_messages_used, monthly_images_used,
             total_credits_used, total_actions, subscription_started_at,
             subscription_expires_at, subscription_provider, deleted_at, created_at, updated_at
             FROM users
             WHERE id = $1`,
            [userId]
        );

        if (userResult.rowCount === 0) {
            return res.status(404).json({ error: "User not found" });
        }

        const [usageResult, paymentsResult, chatsResult] = await Promise.all([
            pool.query(
                `SELECT id, type, model, credits_used, metadata, created_at
                 FROM usage_logs
                 WHERE user_id = $1
                 ORDER BY created_at DESC
                 LIMIT 25`,
                [userId]
            ),
            pool.query(
                `SELECT id, amount, currency, payment_type, status, metadata, created_at
                 FROM payments
                 WHERE user_id = $1
                 ORDER BY created_at DESC
                 LIMIT 10`,
                [userId]
            ),
            pool.query(
                `SELECT id, title, model, created_at, updated_at
                 FROM chats
                 WHERE user_id = $1
                 ORDER BY updated_at DESC NULLS LAST, created_at DESC
                 LIMIT 10`,
                [userId]
            )
        ]);

        res.json({
            user: userResult.rows[0],
            activity: {
                usage: usageResult.rows,
                payments: paymentsResult.rows,
                chats: chatsResult.rows
            }
        });
    } catch (err) {
        console.error('Admin Get User Details Error:', err);
        res.status(500).json({ error: 'Failed to fetch user details' });
    }
};

/**
 * Update basic user profile fields
 */
export const updateUserProfile = async (req: any, res: any) => {
    try {
        const { userId } = req.params;
        const { name, email, emailVerified } = req.body;

        if (email !== undefined && !String(email).trim()) {
            return res.status(400).json({ error: "Email cannot be empty" });
        }

        const result = await pool.query(
            `UPDATE users
             SET name = COALESCE($1, name),
                 email = COALESCE($2, email),
                 email_verified = COALESCE($3, email_verified),
                 updated_at = NOW()
             WHERE id = $4
             RETURNING id, email, name, role, subscription_tier as plan, credits,
                       email_verified, deleted_at, updated_at`,
            [
                name === undefined ? null : String(name).trim(),
                email === undefined ? null : String(email).trim().toLowerCase(),
                emailVerified === undefined ? null : Boolean(emailVerified),
                userId
            ]
        );

        if (result.rowCount === 0) {
            return res.status(404).json({ error: "User not found" });
        }

        res.json({ user: result.rows[0], message: "User profile updated" });
    } catch (err: any) {
        if (err.code === '23505') {
            return res.status(409).json({ error: 'Email is already in use' });
        }
        console.error('Admin Update Profile Error:', err);
        res.status(500).json({ error: 'Failed to update profile' });
    }
};

/**
 * Update user role
 */
export const updateUserRole = async (req: any, res: any) => {
    try {
        const { userId } = req.params;
        const { role } = req.body;

        if (!role || !['user', 'admin'].includes(role)) {
            return res.status(400).json({ error: "Invalid role" });
        }

        const result = await pool.query(
            "UPDATE users SET role = $1 WHERE id = $2 RETURNING id, role, email",
            [role, userId]
        );

        if (result.rowCount === 0) {
            return res.status(404).json({ error: "User not found" });
        }

        res.json({ user: result.rows[0], message: `User role updated to ${role}` });
    } catch (err) {
        console.error('Admin Update Role Error:', err);
        res.status(500).json({ error: 'Failed to update role' });
    }
};

/**
 * Delete user
 */
export const deleteUser = async (req: any, res: any) => {
    try {
        const { userId } = req.params;

        if (userId === req.user.id) {
            return res.status(400).json({ error: "Cannot delete yourself" });
        }

        await pool.query("DELETE FROM users WHERE id = $1", [userId]);
        res.json({ message: "User deleted successfully" });
    } catch (err) {
        console.error('Admin Delete User Error:', err);
        res.status(500).json({ error: 'Failed to delete user' });
    }
};

/**
 * Deactivate or reactivate a user using deleted_at.
 */
export const updateUserStatus = async (req: any, res: any) => {
    try {
        const { userId } = req.params;
        const { status } = req.body;

        if (!['active', 'deactivated'].includes(status)) {
            return res.status(400).json({ error: "Invalid status" });
        }

        if (status === 'deactivated' && userId === req.user.id) {
            return res.status(400).json({ error: "Cannot deactivate yourself" });
        }

        const result = await pool.query(
            `UPDATE users
             SET deleted_at = CASE WHEN $1 = 'deactivated' THEN NOW() ELSE NULL END,
                 updated_at = NOW()
             WHERE id = $2
             RETURNING id, deleted_at, updated_at`,
            [status, userId]
        );

        if (result.rowCount === 0) {
            return res.status(404).json({ error: "User not found" });
        }

        res.json({ user: result.rows[0], message: `User ${status}` });
    } catch (err) {
        console.error('Admin Update Status Error:', err);
        res.status(500).json({ error: 'Failed to update status' });
    }
};

/**
 * Update user plan (subscription tier)
 * Sets credits to the new plan's default value
 */
export const updateUserPlan = async (req: any, res: any) => {
    try {
        const { userId } = req.params;
        const { plan } = req.body;

        if (!plan) {
            return res.status(400).json({ error: "Plan is required" });
        }

        // Get plan config to find default credits
        const planConfig = (PRICING_TIERS as Record<string, any>)[plan.toUpperCase()];
        
        if (!planConfig) {
            return res.status(400).json({ error: "Invalid plan type" });
        }

        const defaultCredits = planConfig.credits || 0;

        const result = await pool.query(
            `UPDATE users 
             SET subscription_tier = $1, 
                 credits = $2,
                 last_credit_reset = NOW()
             WHERE id = $3 
             RETURNING id, subscription_tier as plan, credits`,
            [plan.toLowerCase(), defaultCredits, userId]
        );

        if (result.rowCount === 0) {
            return res.status(404).json({ error: "User not found" });
        }

        res.json({ 
            user: result.rows[0], 
            message: `User plan updated to ${plan} and credits reset to ${defaultCredits}` 
        });
    } catch (err) {
        console.error('Admin Update Plan Error:', err);
        res.status(500).json({ error: 'Failed to update plan' });
    }
};

/**
 * Update user credits
 */
export const updateUserCredits = async (req: any, res: any) => {
    try {
        const { userId } = req.params;
        const { credits } = req.body;
        const parsedCredits = Number(credits);

        if (!Number.isInteger(parsedCredits) || parsedCredits < 0) {
            return res.status(400).json({ error: "Credits must be a non-negative integer" });
        }

        const result = await pool.query(
            "UPDATE users SET credits = $1, updated_at = NOW() WHERE id = $2 RETURNING id, credits, updated_at",
            [parsedCredits, userId]
        );

        if (result.rowCount === 0) return res.status(404).json({ error: "User not found" });
        res.json({ user: result.rows[0], message: "Credits updated" });
    } catch (err) {
        res.status(500).json({ error: 'server_error' });
    }
};

/**
 * Reset daily usage counters and refresh plan credits.
 */
export const resetUserUsage = async (req: any, res: any) => {
    try {
        const { userId } = req.params;

        const userResult = await pool.query(
            "SELECT subscription_tier FROM users WHERE id = $1",
            [userId]
        );

        if (userResult.rowCount === 0) {
            return res.status(404).json({ error: "User not found" });
        }

        const plan = userResult.rows[0].subscription_tier || 'free';
        const planConfig = (PRICING_TIERS as Record<string, any>)[plan.toUpperCase()] || PRICING_TIERS.FREE;
        const credits = Math.max(0, planConfig.credits || planConfig.dailyCredits || 0);

        const result = await pool.query(
            `UPDATE users
             SET credits = $1,
                 daily_credits_used = 0,
                 daily_images_used = 0,
                 daily_messages_used = 0,
                 free_images_remaining = CASE WHEN subscription_tier = 'free' THEN 1 ELSE free_images_remaining END,
                 free_images_reset_at = NOW(),
                 last_credit_reset = NOW(),
                 updated_at = NOW()
             WHERE id = $2
             RETURNING id, credits, daily_credits_used, daily_images_used,
                       daily_messages_used, free_images_remaining, updated_at`,
            [credits, userId]
        );

        res.json({ user: result.rows[0], message: "Daily usage reset" });
    } catch (err) {
        console.error('Admin Reset Usage Error:', err);
        res.status(500).json({ error: 'Failed to reset usage' });
    }
};

export const getAllChats = async (req: any, res: any) => {
    try {
        const result = await pool.query(
            `SELECT c.id, c.user_id, u.email, c.title, c.model, c.created_at 
             FROM chats c
             JOIN users u ON c.user_id = u.id
             ORDER BY c.created_at DESC LIMIT 100`
        );
        res.json({ chats: result.rows });
    } catch (err) {
        res.status(500).json({ error: 'Failed to fetch chats' });
    }
};

export const getModelConfigs = async (req: any, res: any) => {
    try {
        const result = await pool.query("SELECT * FROM ai_model_configs ORDER BY created_at DESC");
        res.json({ models: result.rows });
    } catch (err) {
        res.status(500).json({ error: 'Failed to fetch model configs' });
    }
};

export const updateModelConfig = async (req: any, res: any) => {
    try {
        const { modelId } = req.params;
        const { is_active, config } = req.body;
        const result = await pool.query(
            "UPDATE ai_model_configs SET is_active = $1, config = $2, updated_at = NOW() WHERE model_id = $3 RETURNING *",
            [is_active, config, modelId]
        );
        res.json({ model: result.rows[0] });
    } catch (err) {
        res.status(500).json({ error: 'Failed to update model config' });
    }
};

export const getVideoJobs = async (req: any, res: any) => {
    try {
        const result = await pool.query(
            `SELECT v.*, u.email 
             FROM video_render_jobs v
             JOIN users u ON v.user_id = u.id
             ORDER BY v.created_at DESC LIMIT 50`
        );
        res.json({ jobs: result.rows });
    } catch (err) {
        res.status(500).json({ error: 'Failed to fetch video jobs' });
    }
};

export const getImageJobs = async (req: any, res: any) => {
    try {
        const query = req.query || {};
        const page = Math.max(Number.parseInt(query.page, 10) || 1, 1);
        const limit = Math.min(Math.max(Number.parseInt(query.limit, 10) || 24, 1), 100);
        const offset = (page - 1) * limit;
        const search = String(query.search || '').trim().slice(0, 200);
        const provider = String(query.provider || '').trim().slice(0, 100);
        const filters: any[] = [];
        const filterParams: any[] = [];

        if (search) {
            filterParams.push(`%${search}%`);
            const searchParam = `$${filterParams.length}`;
            filters.push(`(
                i.prompt ILIKE ${searchParam}
                OR i.provider ILIKE ${searchParam}
                OR COALESCE(i.style, '') ILIKE ${searchParam}
                OR COALESCE(u.email, '') ILIKE ${searchParam}
                OR COALESCE(u.name, '') ILIKE ${searchParam}
            )`);
        }

        if (provider) {
            filterParams.push(provider.toLowerCase());
            filters.push(`LOWER(i.provider) = $${filterParams.length}`);
        }

        const whereClause = filters.length > 0 ? `WHERE ${filters.join(' AND ')}` : '';
        const jobsParams = [...filterParams, limit, offset];
        const limitParam = `$${filterParams.length + 1}`;
        const offsetParam = `$${filterParams.length + 2}`;

        const [jobsResult, countResult, statsResult, providerResult, configResult] = await Promise.all([
            pool.query(
                `SELECT i.id, i.user_id, u.email, u.name, i.prompt, i.style,
                        i.provider, i.image_url, i.width, i.height, i.negative_prompt,
                        i.generation_time_ms, i.is_favorite, i.created_at,
                        'completed' as status
                 FROM image_generations i
                 LEFT JOIN users u ON i.user_id = u.id
                 ${whereClause}
                 ORDER BY i.created_at DESC
                 LIMIT ${limitParam} OFFSET ${offsetParam}`,
                jobsParams
            ),
            pool.query(
                `SELECT COUNT(*) as total
                 FROM image_generations i
                 LEFT JOIN users u ON i.user_id = u.id
                 ${whereClause}`,
                filterParams
            ),
            pool.query(`
                SELECT
                    COUNT(*) as total,
                    COUNT(*) FILTER (WHERE created_at >= CURRENT_DATE) as generated_today,
                    COUNT(DISTINCT provider) as providers,
                    COUNT(*) FILTER (WHERE is_favorite = TRUE) as favorites,
                    COALESCE(AVG(generation_time_ms) FILTER (WHERE generation_time_ms IS NOT NULL), 0) as avg_generation_ms
                FROM image_generations
            `),
            pool.query(`
                SELECT provider, COUNT(*) as count, MAX(created_at) as last_generated_at
                FROM image_generations
                GROUP BY provider
                ORDER BY count DESC, provider ASC
            `),
            safeQuery(`
                SELECT model_id, is_active, config, updated_at
                FROM ai_model_configs
                ORDER BY model_id
            `)
        ]);

        const providerCounts = new Map(
            providerResult.rows.map((row) => [String(row.provider).toLowerCase(), asNumber(row.count)])
        );
        const overrides = new Map<string, any>(configResult.rows.map((row: any) => [row.model_id, row]));
        const imageModelTerms = ['image', 'flux', 'sdxl', 'stability', 'imagen', 'recraft', 'ideogram', 'midjourney', 'seedream'];
        const models = new Map<string, any>();

        Object.entries(API_MODELS)
            .filter(([, model]) => model.type === 'image' && model.provider !== 'internal')
            .forEach(([modelId, model]) => {
                const override = overrides.get(modelId);
                const config = override?.config || {};
                models.set(modelId, {
                    modelId,
                    name: config.name || model.name || modelId,
                    provider: config.provider || model.provider || modelId,
                    active: override ? override.is_active !== false : true,
                    tier: config.tier || model.tier || 'custom',
                    creditCost: asNumber(config.creditCost, asNumber(model.creditCost)),
                    description: config.description || model.description || '',
                    usageCount: providerCounts.get(modelId.toLowerCase()) || 0,
                    configured: Boolean(override),
                    updatedAt: override?.updated_at || null
                });
            });

        configResult.rows.forEach((row: any) => {
            if (models.has(row.model_id)) return;
            const config = row.config || {};
            const searchable = `${row.model_id} ${config.provider || ''} ${config.type || ''}`.toLowerCase();
            const isImageModel = config.type === 'image' || imageModelTerms.some((term) => searchable.includes(term));
            if (!isImageModel || config.provider === 'internal') return;

            models.set(row.model_id, {
                modelId: row.model_id,
                name: config.name || row.model_id,
                provider: config.provider || row.model_id,
                active: row.is_active !== false,
                tier: config.tier || 'custom',
                creditCost: asNumber(config.creditCost),
                description: config.description || '',
                usageCount: providerCounts.get(String(row.model_id).toLowerCase()) || 0,
                configured: true,
                updatedAt: row.updated_at || null
            });
        });

        const total = asNumber(one(countResult.rows).total);
        const stats = one(statsResult.rows);

        res.set('Cache-Control', 'no-store');
        res.json({
            meta: {
                generatedAt: new Date().toISOString()
            },
            stats: {
                total: asNumber(stats.total),
                generatedToday: asNumber(stats.generated_today),
                providers: asNumber(stats.providers),
                favorites: asNumber(stats.favorites),
                averageGenerationMs: Math.round(asNumber(stats.avg_generation_ms))
            },
            pagination: {
                page,
                limit,
                total,
                totalPages: Math.max(Math.ceil(total / limit), 1)
            },
            providers: providerResult.rows.map((row) => ({
                provider: row.provider,
                count: asNumber(row.count),
                lastGeneratedAt: row.last_generated_at
            })),
            models: Array.from(models.values()),
            jobs: jobsResult.rows.map((row) => ({
                id: row.id,
                userId: row.user_id,
                email: row.email,
                name: row.name,
                prompt: row.prompt,
                style: row.style,
                provider: row.provider,
                model: row.provider,
                imageUrl: getAdminAssetUrl(req, row.image_url),
                width: row.width,
                height: row.height,
                negativePrompt: row.negative_prompt,
                generationTimeMs: row.generation_time_ms,
                favorite: Boolean(row.is_favorite),
                status: row.status,
                createdAt: row.created_at,
                created_at: row.created_at
            }))
        });
    } catch (err) {
        console.error('Admin Image Jobs Error:', err);
        res.status(500).json({ error: 'Failed to fetch image jobs' });
    }
};

export const getAudioJobs = async (req: any, res: any) => {
    try {
        const query = req.query || {};
        const page = Math.max(Number.parseInt(query.page, 10) || 1, 1);
        const limit = Math.min(Math.max(Number.parseInt(query.limit, 10) || 24, 1), 100);
        const offset = (page - 1) * limit;
        const search = String(query.search || '').trim().slice(0, 200);
        const audioType = String(query.type || '').trim().slice(0, 80);
        const provider = String(query.provider || '').trim().slice(0, 100);
        const filters: any[] = [];
        const filterParams: any[] = [];

        if (search) {
            filterParams.push(`%${search}%`);
            const searchParam = `$${filterParams.length}`;
            filters.push(`(
                a.prompt ILIKE ${searchParam}
                OR COALESCE(a.title, '') ILIKE ${searchParam}
                OR COALESCE(a.genre, '') ILIKE ${searchParam}
                OR COALESCE(a.provider, '') ILIKE ${searchParam}
                OR COALESCE(a.voice_id, '') ILIKE ${searchParam}
                OR COALESCE(u.email, '') ILIKE ${searchParam}
                OR COALESCE(u.name, '') ILIKE ${searchParam}
            )`);
        }

        if (audioType) {
            filterParams.push(audioType.toLowerCase());
            filters.push(`LOWER(COALESCE(a.audio_type, 'music')) = $${filterParams.length}`);
        }

        if (provider) {
            filterParams.push(provider.toLowerCase());
            filters.push(`LOWER(COALESCE(a.provider, 'unknown')) = $${filterParams.length}`);
        }

        const whereClause = filters.length > 0 ? `WHERE ${filters.join(' AND ')}` : '';
        const jobsParams = [...filterParams, limit, offset];
        const limitParam = `$${filterParams.length + 1}`;
        const offsetParam = `$${filterParams.length + 2}`;

        const [itemsResult, countResult, statsResult, providersResult, typesResult] = await Promise.all([
            pool.query(
                `SELECT a.id, a.user_id, u.email, u.name, a.prompt, a.title, a.genre,
                        a.audio_url, a.cover_url, a.lyrics, a.duration, a.provider, a.status,
                        a.generation_time_ms, a.audio_type, a.voice_id, a.settings, a.metadata,
                        a.parent_id, a.download_count, a.last_downloaded_at, a.created_at
                 FROM audio_generations a
                 LEFT JOIN users u ON a.user_id = u.id
                 ${whereClause}
                 ORDER BY a.created_at DESC
                 LIMIT ${limitParam} OFFSET ${offsetParam}`,
                jobsParams
            ),
            pool.query(
                `SELECT COUNT(*) as total
                 FROM audio_generations a
                 LEFT JOIN users u ON a.user_id = u.id
                 ${whereClause}`,
                filterParams
            ),
            pool.query(`
                SELECT
                    COUNT(*) as total,
                    COUNT(*) FILTER (WHERE created_at >= CURRENT_DATE) as generated_today,
                    COUNT(*) FILTER (WHERE LOWER(COALESCE(audio_type, '')) LIKE '%voice%') as voice_count,
                    COUNT(*) FILTER (WHERE LOWER(COALESCE(audio_type, '')) LIKE '%sound%') as sound_count,
                    COUNT(*) FILTER (
                        WHERE LOWER(COALESCE(audio_type, 'music')) NOT LIKE '%voice%'
                          AND LOWER(COALESCE(audio_type, 'music')) NOT LIKE '%sound%'
                    ) as music_count,
                    COUNT(DISTINCT provider) as providers,
                    COALESCE(SUM(download_count), 0) as downloads,
                    COALESCE(AVG(generation_time_ms) FILTER (WHERE generation_time_ms IS NOT NULL), 0) as avg_generation_ms
                FROM audio_generations
            `),
            pool.query(`
                SELECT COALESCE(provider, 'unknown') as provider, COUNT(*) as count,
                       MAX(created_at) as last_generated_at
                FROM audio_generations
                GROUP BY COALESCE(provider, 'unknown')
                ORDER BY count DESC, provider ASC
            `),
            pool.query(`
                SELECT COALESCE(audio_type, 'music') as type, COUNT(*) as count
                FROM audio_generations
                GROUP BY COALESCE(audio_type, 'music')
                ORDER BY count DESC, type ASC
            `)
        ]);

        const total = asNumber(one(countResult.rows).total);
        const stats = one(statsResult.rows);

        res.set('Cache-Control', 'no-store');
        res.json({
            meta: { generatedAt: new Date().toISOString() },
            stats: {
                total: asNumber(stats.total),
                generatedToday: asNumber(stats.generated_today),
                music: asNumber(stats.music_count),
                voice: asNumber(stats.voice_count),
                soundEffects: asNumber(stats.sound_count),
                providers: asNumber(stats.providers),
                downloads: asNumber(stats.downloads),
                averageGenerationMs: Math.round(asNumber(stats.avg_generation_ms))
            },
            pagination: {
                page,
                limit,
                total,
                totalPages: Math.max(Math.ceil(total / limit), 1)
            },
            providers: providersResult.rows.map((row) => ({
                provider: row.provider,
                count: asNumber(row.count),
                lastGeneratedAt: row.last_generated_at
            })),
            types: typesResult.rows.map((row) => ({
                type: row.type,
                count: asNumber(row.count)
            })),
            generationOptions: {
                voiceProviders: [
                    { id: 'openai', label: 'OpenAI' },
                    { id: 'elevenlabs', label: 'ElevenLabs' }
                ],
                voiceModels: {
                    openai: [
                        { id: 'tts-1', label: 'TTS-1 Standard' },
                        { id: 'tts-1-hd', label: 'TTS-1 HD' }
                    ],
                    elevenlabs: [
                        { id: 'eleven_multilingual_v2', label: 'Multilingual v2' },
                        { id: 'eleven_turbo_v2_5', label: 'Turbo v2.5' },
                        { id: 'eleven_flash_v2_5', label: 'Flash v2.5' }
                    ]
                },
                musicProviders: [
                    { id: 'suno', label: 'Suno' },
                    { id: 'elevenlabs', label: 'ElevenLabs' }
                ],
                musicModels: [
                    { id: 'music_v1', label: 'Music v1' },
                    { id: 'music_v1_expressive', label: 'Expressive' },
                    { id: 'music_v1_fast', label: 'Fast draft' }
                ],
                outputFormats: [
                    { id: 'mp3_44100_128', label: 'MP3 standard' },
                    { id: 'mp3_44100_192', label: 'MP3 high' },
                    { id: 'pcm_44100', label: 'WAV/PCM' }
                ],
                genres: ['Any', 'Pop', 'Hip-Hop', 'R&B', 'Rock', 'Electronic', 'Lo-Fi', 'Jazz', 'Classical', 'Ambient', 'Cinematic'],
                moods: ['Any', 'Happy', 'Sad', 'Romantic', 'Energetic', 'Dark', 'Dreamy', 'Hopeful', 'Epic', 'Calm'],
                soundCategories: ['Cinematic', 'Nature', 'Foley', 'Technology', 'Ambient', 'Impact', 'Transition', 'Other']
            },
            items: itemsResult.rows.map((row) => ({
                id: row.id,
                userId: row.user_id,
                email: row.email,
                name: row.name,
                prompt: row.prompt,
                title: row.title,
                genre: row.genre,
                audioUrl: getAdminAssetUrl(req, row.audio_url),
                coverUrl: getAdminAssetUrl(req, row.cover_url),
                lyrics: row.lyrics,
                duration: row.duration,
                provider: row.provider || 'unknown',
                status: row.status,
                generationTimeMs: row.generation_time_ms,
                audioType: row.audio_type || 'music',
                voiceId: row.voice_id,
                settings: row.settings || {},
                metadata: row.metadata || {},
                parentId: row.parent_id,
                downloadCount: asNumber(row.download_count),
                lastDownloadedAt: row.last_downloaded_at,
                createdAt: row.created_at
            }))
        });
    } catch (err) {
        console.error('Admin Audio Jobs Error:', err);
        res.status(500).json({ error: 'Failed to fetch audio generations' });
    }
};

export const getBillingStats = async (req: any, res: any) => {
    try {
        const currencyResult = await pool.query(`
            SELECT DISTINCT UPPER(COALESCE(currency, 'USD')) as currency
            FROM payments
            ORDER BY currency
        `);
        const availableCurrencies = currencyResult.rows.map((row) => row.currency).filter(Boolean);
        const requestedCurrency = normalizeBillingCurrency(req.query.currency);
        const selectedCurrency = availableCurrencies.includes(requestedCurrency)
            ? requestedCurrency
            : (availableCurrencies[0] || requestedCurrency || 'USD');

        const usage = await pool.query(`
            SELECT 
                COALESCE(SUM(credits_used), 0) as total_credits,
                COUNT(*) as total_actions,
                type
            FROM usage_logs 
            WHERE created_at > NOW() - INTERVAL '30 days'
            GROUP BY type
        `);

        const costBreakdown = await pool.query(`
            SELECT
                COALESCE(NULLIF(model, ''), 'unknown') as type,
                COUNT(*) as total_actions,
                COALESCE(SUM(provider_cost), 0) as provider_cost
            FROM ai_requests
            WHERE created_at > NOW() - INTERVAL '30 days'
            GROUP BY COALESCE(NULLIF(model, ''), 'unknown')
            ORDER BY provider_cost DESC
        `);

        const summary = await pool.query(`
            SELECT
                COALESCE(SUM(CASE WHEN status = 'completed' THEN amount ELSE 0 END), 0) / 100.0 as total_revenue,
                COALESCE(SUM(CASE WHEN status = 'completed' AND created_at >= date_trunc('month', NOW()) THEN amount ELSE 0 END), 0) / 100.0 as month_revenue,
                COALESCE(SUM(CASE WHEN status = 'completed' AND created_at >= date_trunc('month', NOW()) - INTERVAL '1 month' AND created_at < date_trunc('month', NOW()) THEN amount ELSE 0 END), 0) / 100.0 as previous_month_revenue,
                COALESCE(SUM(CASE WHEN status = 'pending' THEN amount ELSE 0 END), 0) / 100.0 as pending_revenue,
                COUNT(*) FILTER (WHERE status = 'completed') as completed_payments,
                COUNT(*) FILTER (WHERE status = 'pending') as pending_payments,
                COUNT(*) FILTER (WHERE status = 'failed') as failed_payments
            FROM payments
            WHERE UPPER(COALESCE(currency, 'USD')) = $1
        `, [selectedCurrency]);

        const costs = await pool.query(`
            SELECT
                COALESCE(SUM(provider_cost), 0) as total_cost,
                COALESCE(SUM(CASE WHEN created_at >= date_trunc('month', NOW()) THEN provider_cost ELSE 0 END), 0) as month_cost,
                COALESCE(SUM(CASE WHEN created_at >= date_trunc('month', NOW()) - INTERVAL '1 month' AND created_at < date_trunc('month', NOW()) THEN provider_cost ELSE 0 END), 0) as previous_month_cost
            FROM ai_requests
        `);

        const subscriptions = await pool.query(`
            SELECT
                (SELECT COUNT(DISTINCT user_id)
                 FROM subscriptions
                 WHERE LOWER(status) IN ('active', 'approved')) as active_subscriptions,
                COUNT(*) FILTER (WHERE deleted_at IS NULL AND subscription_tier != 'free') as paid_plan_users,
                COUNT(*) FILTER (WHERE deleted_at IS NULL AND subscription_tier = 'free') as free_users,
                COUNT(*) FILTER (WHERE deleted_at IS NULL) as total_active_users
            FROM users
        `);

        const planBreakdown = await pool.query(`
            SELECT subscription_tier as plan, COUNT(*) as count
            FROM users
            WHERE deleted_at IS NULL
            GROUP BY subscription_tier
            ORDER BY count DESC
        `);

        const revenueSeries = await pool.query(`
            SELECT DATE(created_at) as date, COALESCE(SUM(amount), 0) / 100.0 as revenue
            FROM payments
            WHERE status = 'completed'
              AND UPPER(COALESCE(currency, 'USD')) = $1
              AND created_at >= NOW() - INTERVAL '30 days'
            GROUP BY DATE(created_at)
            ORDER BY date ASC
        `, [selectedCurrency]);

        const paymentStatus = await pool.query(`
            SELECT status, COUNT(*) as count, COALESCE(SUM(amount), 0) / 100.0 as amount
            FROM payments
            WHERE UPPER(COALESCE(currency, 'USD')) = $1
            GROUP BY status
            ORDER BY count DESC
        `, [selectedCurrency]);

        const revenueBySource = await pool.query(`
            SELECT
                ${BILLING_SOURCE_SQL} as source,
                COUNT(*) as count,
                COALESCE(SUM(amount), 0) / 100.0 as revenue
            FROM payments p
            WHERE p.status = 'completed'
              AND UPPER(COALESCE(p.currency, 'USD')) = $1
            GROUP BY ${BILLING_SOURCE_SQL}
            ORDER BY revenue DESC
        `, [selectedCurrency]);

        const [subscriptionMetrics, subscriptionPlanRows, creditCommerce, providerBreakdown, productSales, webhookHealth] = await Promise.all([
            pool.query(`
                SELECT
                    COUNT(*) FILTER (WHERE LOWER(status) IN ('active', 'approved', 'authenticated')) as active,
                    COUNT(*) FILTER (WHERE LOWER(status) = 'pending') as pending,
                    COUNT(*) FILTER (WHERE LOWER(status) IN ('past_due', 'failed', 'suspended')) as at_risk,
                    COUNT(*) FILTER (WHERE LOWER(status) IN ('cancelled', 'canceled')) as cancelled,
                    COUNT(*) FILTER (WHERE LOWER(status) IN ('cancelled', 'canceled') AND COALESCE(cancel_at, updated_at) >= NOW() - INTERVAL '30 days') as cancelled_30d,
                    COUNT(*) FILTER (WHERE LOWER(status) IN ('active', 'approved', 'authenticated') AND COALESCE(start_date, created_at) >= NOW() - INTERVAL '30 days') as new_30d,
                    COUNT(*) FILTER (WHERE LOWER(status) IN ('active', 'approved', 'authenticated') AND next_billing_date BETWEEN NOW() AND NOW() + INTERVAL '7 days') as renewals_7d,
                    COUNT(DISTINCT user_id) FILTER (WHERE LOWER(status) IN ('active', 'approved', 'authenticated')) as active_users
                FROM subscriptions
            `),
            pool.query(`
                SELECT COALESCE(plan, 'unknown') as plan,
                       COALESCE(billing_period, 'monthly') as billing_period,
                       LOWER(COALESCE(status, 'unknown')) as status,
                       COALESCE(provider, 'unknown') as provider,
                       COUNT(*) as count,
                       COUNT(DISTINCT user_id) as users,
                       COALESCE(SUM(plan_credits), 0) as plan_credits
                FROM subscriptions
                GROUP BY plan, billing_period, LOWER(COALESCE(status, 'unknown')), provider
                ORDER BY count DESC
            `),
            pool.query(`
                SELECT source, COALESCE(service, 'general') as service,
                       COUNT(*) as grants,
                       COUNT(DISTINCT user_id) as customers,
                       COALESCE(SUM(credits_granted), 0) as credits_granted,
                       COALESCE(SUM(credits_remaining), 0) as credits_remaining,
                       COALESCE(SUM(credits_granted - credits_remaining), 0) as credits_consumed
                FROM credit_grants
                WHERE source IN ('payg', 'addon')
                GROUP BY source, COALESCE(service, 'general')
                ORDER BY source, credits_granted DESC
            `),
            pool.query(`
                SELECT COALESCE(p.provider, 'unknown') as provider,
                       COUNT(*) as payments,
                       COUNT(*) FILTER (WHERE p.status = 'completed') as completed,
                       COUNT(*) FILTER (WHERE p.status = 'pending') as pending,
                       COUNT(*) FILTER (WHERE p.status = 'failed') as failed,
                       COALESCE(SUM(p.amount) FILTER (WHERE p.status = 'completed'), 0) / 100.0 as revenue
                FROM payments p
                WHERE UPPER(COALESCE(p.currency, 'USD')) = $1
                GROUP BY COALESCE(p.provider, 'unknown')
                ORDER BY revenue DESC
            `, [selectedCurrency]),
            pool.query(`
                SELECT COALESCE(p.metadata->>'plan', p.metadata->>'packageId', 'unknown') as product_id,
                       ${BILLING_SOURCE_SQL} as source,
                       COUNT(*) as sales,
                       COALESCE(SUM((p.metadata->>'credits')::numeric) FILTER (WHERE p.metadata->>'credits' ~ '^[0-9]+(\\.[0-9]+)?$'), 0) as credits_sold,
                       COALESCE(SUM(p.amount), 0) / 100.0 as revenue
                FROM payments p
                WHERE p.status = 'completed'
                  AND UPPER(COALESCE(p.currency, 'USD')) = $1
                GROUP BY COALESCE(p.metadata->>'plan', p.metadata->>'packageId', 'unknown'), ${BILLING_SOURCE_SQL}
                ORDER BY revenue DESC
            `, [selectedCurrency]),
            pool.query(`
                SELECT LOWER(COALESCE(status, 'unknown')) as status, COUNT(*) as count
                FROM billing_webhook_events
                WHERE created_at >= NOW() - INTERVAL '7 days'
                GROUP BY LOWER(COALESCE(status, 'unknown'))
                ORDER BY count DESC
            `)
        ]);

        const costColors = ['#2563eb', '#059669', '#d97706', '#7c3aed', '#0891b2', '#64748b'];
        const costRows = costBreakdown.rows.map((row, index) => ({
            type: row.type,
            totalActions: Number(row.total_actions || 0),
            providerCost: Number(row.provider_cost || 0),
            costCurrency: 'USD',
            color: costColors[index % costColors.length]
        }));

        const summaryRow = summary.rows[0] || {};
        const costRow = costs.rows[0] || {};
        const subscriptionRow = subscriptions.rows[0] || {};
        const monthRevenue = Number(summaryRow.month_revenue || 0);
        const previousMonthRevenue = Number(summaryRow.previous_month_revenue || 0);
        const monthCost = Number(costRow.month_cost || 0);
        const totalRevenue = Number(summaryRow.total_revenue || 0);
        const totalCost = Number(costRow.total_cost || 0);
        const canCalculateProfit = selectedCurrency === 'USD';
        const subscriptionMetricRow = subscriptionMetrics.rows[0] || {};
        const activePlanRows = subscriptionPlanRows.rows.filter((row) => ['active', 'approved', 'authenticated'].includes(row.status));
        const mrr = activePlanRows.reduce((sum, row) => {
            const plan: any = getPlanConfig(row.plan);
            if (!plan || plan.internal || plan.id === 'free') return sum;
            const yearly = row.billing_period === 'yearly' || String(row.plan).includes('_yearly');
            const monthlyPrice = yearly ? Number(plan.priceYearly || 0) / 12 : Number(plan.price || 0);
            return sum + (monthlyPrice * Number(row.count || 0));
        }, 0);
        const activeSubscriptionCount = Number(subscriptionMetricRow.active || 0);
        const cancellations30d = Number(subscriptionMetricRow.cancelled_30d || 0);
        const churnDenominator = activeSubscriptionCount + cancellations30d;
        const sourceRevenue = Object.fromEntries(revenueBySource.rows.map((row) => [row.source, Number(row.revenue || 0)]));

        const planCatalog = Object.values(PRICING_TIERS)
            .filter((plan: any) => !plan.internal)
            .map((plan: any) => ({
                id: plan.id,
                name: plan.name,
                price: Number(plan.price || 0),
                priceYearly: Number(plan.priceYearly || 0),
                credits: Number(plan.monthlyCredits || plan.credits || plan.dailyCredits || 0),
                popular: Boolean(plan.popular)
            }));
        const paygCatalog = Object.values(PAYG_SERVICES).map((service) => ({
            id: service.id,
            name: service.name,
            description: service.description,
            baseCredits: Number(service.baseCredits || 0),
            unitName: service.unitName,
            packages: service.packages || []
        }));

        res.set('Cache-Control', 'no-store');

        res.json({
            meta: {
                generatedAt: new Date().toISOString(),
                revenueWindowDays: 30
            },
            currency: selectedCurrency,
            availableCurrencies,
            costCurrency: 'USD',
            stats: {
                totalRevenue,
                monthRevenue,
                previousMonthRevenue,
                pendingRevenue: Number(summaryRow.pending_revenue || 0),
                providerCost: totalCost,
                monthProviderCost: monthCost,
                grossProfit: canCalculateProfit ? Number((totalRevenue - totalCost).toFixed(2)) : null,
                monthProfit: canCalculateProfit ? Number((monthRevenue - monthCost).toFixed(2)) : null,
                profitAvailable: canCalculateProfit,
                revenueGrowth: previousMonthRevenue > 0
                    ? Number((((monthRevenue - previousMonthRevenue) / previousMonthRevenue) * 100).toFixed(1))
                    : 0,
                completedPayments: Number(summaryRow.completed_payments || 0),
                pendingPayments: Number(summaryRow.pending_payments || 0),
                failedPayments: Number(summaryRow.failed_payments || 0),
                activeSubscriptions: activeSubscriptionCount,
                paidPlanUsers: Number(subscriptionRow.paid_plan_users || 0),
                freeUsers: Number(subscriptionRow.free_users || 0),
                totalActiveUsers: Number(subscriptionRow.total_active_users || 0),
                mrr: Number(mrr.toFixed(2)),
                arr: Number((mrr * 12).toFixed(2)),
                churnRate: churnDenominator > 0 ? Number(((cancellations30d / churnDenominator) * 100).toFixed(2)) : 0,
                newSubscriptions30d: Number(subscriptionMetricRow.new_30d || 0),
                renewalsDue7d: Number(subscriptionMetricRow.renewals_7d || 0),
                subscriptionsAtRisk: Number(subscriptionMetricRow.at_risk || 0),
                paygRevenue: sourceRevenue.payg || 0,
                addonRevenue: sourceRevenue.addon || 0,
                subscriptionRevenue: sourceRevenue.subscription || 0
            },
            breakdown: costRows,
            plans: planBreakdown.rows.map((row) => ({
                plan: row.plan || 'free',
                count: Number(row.count || 0)
            })),
            revenueBySource: revenueBySource.rows.map(row => ({
                source: row.source,
                count: Number(row.count || 0),
                revenue: Number(row.revenue || 0)
            })),
            revenueSeries: revenueSeries.rows.map((row) => ({
                date: row.date,
                revenue: Number(row.revenue || 0)
            })),
            paymentStatus: paymentStatus.rows.map((row) => ({
                status: row.status,
                count: Number(row.count || 0),
                amount: Number(row.amount || 0)
            })),
            usage: usage.rows.map((row) => ({
                ...row,
                total_credits: Number(row.total_credits || 0),
                total_actions: Number(row.total_actions || 0)
            })),
            subscriptionAnalytics: {
                status: {
                    active: activeSubscriptionCount,
                    pending: Number(subscriptionMetricRow.pending || 0),
                    atRisk: Number(subscriptionMetricRow.at_risk || 0),
                    cancelled: Number(subscriptionMetricRow.cancelled || 0)
                },
                plans: subscriptionPlanRows.rows.map((row) => ({
                    ...row,
                    count: Number(row.count || 0),
                    users: Number(row.users || 0),
                    planCredits: Number(row.plan_credits || 0)
                }))
            },
            creditCommerce: creditCommerce.rows.map((row) => ({
                ...row,
                grants: Number(row.grants || 0),
                customers: Number(row.customers || 0),
                creditsGranted: Number(row.credits_granted || 0),
                creditsRemaining: Number(row.credits_remaining || 0),
                creditsConsumed: Number(row.credits_consumed || 0)
            })),
            providerBreakdown: providerBreakdown.rows.map((row) => ({
                ...row,
                payments: Number(row.payments || 0),
                completed: Number(row.completed || 0),
                pending: Number(row.pending || 0),
                failed: Number(row.failed || 0),
                revenue: Number(row.revenue || 0)
            })),
            productSales: productSales.rows.map((row) => ({
                ...row,
                sales: Number(row.sales || 0),
                creditsSold: Number(row.credits_sold || 0),
                revenue: Number(row.revenue || 0)
            })),
            webhookHealth: webhookHealth.rows.map((row) => ({ status: row.status, count: Number(row.count || 0) })),
            catalog: {
                plans: planCatalog,
                paygServices: paygCatalog,
                addOns: CREDIT_ADDONS,
                creditPackages: CREDIT_PACKAGES
            },
            revenue: totalRevenue
        });
    } catch (err) {
        console.error('Admin Billing Stats Error:', err);
        res.status(500).json({ error: 'Failed to fetch billing stats' });
    }
};

export const getTransactions = async (req: any, res: any) => {
    try {
        const limit = Math.min(Math.max(Number(req.query.limit) || 50, 1), 200);
        const page = Math.max(Number(req.query.page) || 1, 1);
        const offset = (page - 1) * limit;
        const currency = normalizeBillingCurrency(req.query.currency);
        const status = String(req.query.status || '').trim().toLowerCase();
        const provider = String(req.query.provider || '').trim().toLowerCase();
        const source = String(req.query.source || '').trim().toLowerCase();
        const search = String(req.query.search || '').trim().slice(0, 120);
        const params: any[] = [];
        const filters: any[] = [];
        const addFilter = (expression: any, value: any) => {
            params.push(value);
            filters.push(`${expression} $${params.length}`);
        };

        if (currency) addFilter("UPPER(COALESCE(p.currency, 'USD')) =", currency);
        if (status && status !== 'all') addFilter('LOWER(p.status) =', status);
        if (provider && provider !== 'all') addFilter("LOWER(COALESCE(p.provider, 'unknown')) =", provider);
        if (source && source !== 'all') addFilter(`(${BILLING_SOURCE_SQL}) =`, source);
        if (search) {
            params.push(`%${search}%`);
            filters.push(`(u.email ILIKE $${params.length} OR COALESCE(u.name, '') ILIKE $${params.length}
                OR COALESCE(p.provider_order_id, '') ILIKE $${params.length}
                OR COALESCE(p.provider_payment_id, '') ILIKE $${params.length})`);
        }

        const whereClause = filters.length ? `WHERE ${filters.join(' AND ')}` : '';
        params.push(limit, offset);
        const limitParam = `$${params.length - 1}`;
        const offsetParam = `$${params.length}`;

        const result = await pool.query(
            `SELECT p.id, p.user_id, p.provider, p.provider_order_id, p.razorpay_order_id,
                    p.provider_payment_id, p.provider_subscription_id,
                    p.amount, p.currency, p.payment_type, ${BILLING_SOURCE_SQL} as source,
                    p.status, p.invoice_url, p.auto_renew, p.metadata,
                    p.paid_at, p.created_at, p.updated_at, u.email, u.name,
                    COUNT(*) OVER()::int as total_count
             FROM payments p
             JOIN users u ON p.user_id = u.id
             ${whereClause}
             ORDER BY p.created_at DESC
             LIMIT ${limitParam} OFFSET ${offsetParam}`,
            params
        );
        const total = Number(result.rows[0]?.total_count || 0);
        res.set('Cache-Control', 'no-store');
        res.json({
            meta: { generatedAt: new Date().toISOString() },
            currency: currency || null,
            page,
            pageSize: limit,
            total,
            pages: Math.max(1, Math.ceil(total / limit)),
            transactions: result.rows.map(({ total_count, ...row }: Record<string, any>) => row)
        });
    } catch (err) {
        console.error('Admin Transactions Error:', err);
        res.status(500).json({ error: 'Failed to fetch transactions' });
    }
};

export const getBillingSubscriptions = async (req: any, res: any) => {
    try {
        const limit = Math.min(Math.max(Number(req.query.limit) || 50, 1), 200);
        const page = Math.max(Number(req.query.page) || 1, 1);
        const offset = (page - 1) * limit;
        const status = String(req.query.status || '').trim().toLowerCase();
        const provider = String(req.query.provider || '').trim().toLowerCase();
        const plan = String(req.query.plan || '').trim().toLowerCase();
        const search = String(req.query.search || '').trim().slice(0, 120);
        const params: any[] = [];
        const filters: any[] = [];
        const addFilter = (expression: any, value: any) => {
            params.push(value);
            filters.push(`${expression} $${params.length}`);
        };

        if (status && status !== 'all') addFilter('LOWER(s.status) =', status);
        if (provider && provider !== 'all') addFilter('LOWER(s.provider) =', provider);
        if (plan && plan !== 'all') addFilter("LOWER(REPLACE(s.plan, '_yearly', '')) =", plan.replace('_yearly', ''));
        if (search) {
            params.push(`%${search}%`);
            filters.push(`(u.email ILIKE $${params.length} OR COALESCE(u.name, '') ILIKE $${params.length}
                OR s.id::text ILIKE $${params.length}
                OR COALESCE(s.paypal_subscription_id, '') ILIKE $${params.length}
                OR COALESCE(s.razorpay_subscription_id, '') ILIKE $${params.length})`);
        }

        const whereClause = filters.length ? `WHERE ${filters.join(' AND ')}` : '';
        params.push(limit, offset);
        const limitParam = `$${params.length - 1}`;
        const offsetParam = `$${params.length}`;
        const result = await pool.query(`
            SELECT s.id, s.user_id, s.provider, s.plan, s.billing_period, s.plan_credits,
                   s.status, s.start_date, s.next_billing_date, s.cancel_at,
                   s.cancel_at_period_end, s.current_period_start, s.current_period_end,
                   s.provider_plan_id,
                   COALESCE(s.paypal_subscription_id, s.razorpay_subscription_id) as provider_subscription_id,
                   s.created_at, s.updated_at, u.email, u.name, u.subscription_tier as user_plan,
                   COUNT(*) OVER()::int as total_count
            FROM subscriptions s
            JOIN users u ON u.id = s.user_id
            ${whereClause}
            ORDER BY
                CASE WHEN LOWER(s.status) IN ('active', 'approved', 'authenticated') THEN 0 ELSE 1 END,
                COALESCE(s.next_billing_date, s.current_period_end, s.created_at) ASC
            LIMIT ${limitParam} OFFSET ${offsetParam}
        `, params);
        const total = Number(result.rows[0]?.total_count || 0);

        res.set('Cache-Control', 'no-store');
        res.json({
            meta: { generatedAt: new Date().toISOString() },
            page,
            pageSize: limit,
            total,
            pages: Math.max(1, Math.ceil(total / limit)),
            subscriptions: result.rows.map(({ total_count, ...row }: Record<string, any>) => ({
                ...row,
                plan_credits: Number(row.plan_credits || 0)
            }))
        });
    } catch (err) {
        console.error('Admin Subscriptions Error:', err);
        res.status(500).json({ error: 'Failed to fetch subscriptions' });
    }
};

export const exportBillingCsv = async (req: any, res: any) => {
    try {
        const currency = normalizeBillingCurrency(req.query.currency);
        const params: any[] = [];
        const currencyFilter = currency
            ? `WHERE UPPER(COALESCE(p.currency, 'USD')) = $1`
            : '';
        if (currency) params.push(currency);

        const result = await pool.query(
            `SELECT p.created_at, p.paid_at, p.status, p.provider, p.payment_type,
                    ${BILLING_SOURCE_SQL} as source,
                    p.provider_order_id, p.provider_payment_id, p.provider_subscription_id,
                    p.amount, p.currency, p.invoice_url, u.email
             FROM payments p
             JOIN users u ON p.user_id = u.id
             ${currencyFilter}
             ORDER BY p.created_at DESC
             LIMIT 1000`,
            params
        );

        const header = [
            'created_at', 'paid_at', 'email', 'provider', 'source', 'payment_type', 'status',
            'amount', 'currency', 'provider_order_id', 'provider_payment_id',
            'provider_subscription_id', 'invoice_url'
        ];
        const rows = result.rows.map((row) => [
            row.created_at?.toISOString?.() || row.created_at,
            row.paid_at?.toISOString?.() || row.paid_at,
            row.email,
            row.provider,
            row.source,
            row.payment_type,
            row.status,
            Number(row.amount || 0) / 100,
            row.currency,
            row.provider_order_id,
            row.provider_payment_id,
            row.provider_subscription_id,
            row.invoice_url
        ]);

        const escapeCell = (value: any) => `"${String(value ?? '').replace(/"/g, '""')}"`;
        const csv = [header, ...rows].map((row) => row.map(escapeCell).join(',')).join('\n');
        const filename = currency ? `billing-${currency.toLowerCase()}-export.csv` : 'billing-export.csv';

        res.setHeader('Content-Type', 'text/csv; charset=utf-8');
        res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
        res.send(csv);
    } catch (err) {
        console.error('Admin Billing Export Error:', err);
        res.status(500).json({ error: 'Failed to export billing data' });
    }
};

export const getModerationLogs = async (req: any, res: any) => {
    try {
        const result = await pool.query("SELECT * FROM moderation_logs ORDER BY created_at DESC LIMIT 100");
        res.json({ logs: result.rows });
    } catch (err) {
        res.status(500).json({ error: 'Failed to fetch moderation logs' });
    }
};

export const banIP = async (req: any, res: any) => {
    try {
        const { ip, reason } = req.body;
        await pool.query("INSERT INTO banned_ips (ip, reason) VALUES ($1, $2) ON CONFLICT (ip) DO UPDATE SET reason = $2", [ip, reason]);
        res.json({ message: `IP ${ip} banned` });
    } catch (err) {
        res.status(500).json({ error: 'Failed to ban IP' });
    }
};

export const getBannedIPs = async (req: any, res: any) => {
    try {
        const result = await pool.query("SELECT * FROM banned_ips");
        res.json({ banned: result.rows });
    } catch (err) {
        res.status(500).json({ error: 'Failed to fetch banned IPs' });
    }
};

export const unbanIP = async (req: any, res: any) => {
    try {
        const { ip } = req.params;
        await pool.query("DELETE FROM banned_ips WHERE ip = $1", [ip]);
        res.json({ message: `IP ${ip} unbanned` });
    } catch (err) {
        res.status(500).json({ error: 'Failed to unban IP' });
    }
};

export const deleteModerationLog = async (req: any, res: any) => {
    try {
        const { id } = req.params;
        await pool.query("DELETE FROM moderation_logs WHERE id = $1", [id]);
        res.json({ message: 'Log dismissed' });
    } catch (err) {
        res.status(500).json({ error: 'Failed to delete log' });
    }
};

export const getStorageFiles = async (req: any, res: any) => {
    try {
        const uploadDir = path.resolve(process.cwd(), 'uploads');
        let diskFiles: any[] = [];
        if (fs.existsSync(uploadDir)) {
            const fileNames = fs.readdirSync(uploadDir);
            for (const file of fileNames) {
                const filePath = path.join(uploadDir, file);
                try {
                    const stat = fs.statSync(filePath);
                    if (stat.isFile()) {
                        const ext = path.extname(file).toLowerCase();
                        let type = 'Doc';
                        if (['.png', '.jpg', '.jpeg', '.webp', '.gif', '.svg'].includes(ext)) type = 'Image';
                        else if (['.mp4', '.webm', '.mov', '.avi', '.mkv'].includes(ext)) type = 'Video';
                        else if (['.mp3', '.wav', '.ogg', '.aac', '.flac', '.m4a'].includes(ext)) type = 'Audio';
                        
                        diskFiles.push({
                            name: file,
                            type,
                            size: formatBytesHelper(stat.size),
                            sizeBytes: stat.size,
                            date: stat.mtime.toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }),
                            timestamp: stat.mtime.getTime(),
                            url: `/uploads/${file}`
                        });
                    }
                } catch (e) {
                    // ignore stat error
                }
            }
        }
        diskFiles.sort((a, b) => b.timestamp - a.timestamp);
        res.json({ files: diskFiles.slice(0, 100) });
    } catch (err) {
        console.error('Admin Storage Files Error:', err);
        res.status(500).json({ error: 'Failed to fetch storage files' });
    }
};

export const deleteStorageFile = async (req: any, res: any) => {
    try {
        const { filename } = req.params;
        const cleanName = path.basename(filename);
        const filePath = path.resolve(process.cwd(), 'uploads', cleanName);
        if (fs.existsSync(filePath)) {
            fs.unlinkSync(filePath);
            res.json({ message: 'File deleted successfully' });
        } else {
            res.status(404).json({ error: 'File not found on disk' });
        }
    } catch (err) {
        console.error('Delete Storage File Error:', err);
        res.status(500).json({ error: 'Failed to delete file' });
    }
};

export const getPlugins = async (req: any, res: any) => {
    try {
        const result = await pool.query("SELECT * FROM plugins");
        res.json({ plugins: result.rows });
    } catch (err) {
        res.status(500).json({ error: 'Failed to fetch plugins' });
    }
};

export const addPlugin = async (req: any, res: any) => {
    try {
        const { name, description, category, config } = req.body;
        const result = await pool.query(
            "INSERT INTO plugins (name, description, category, config) VALUES ($1, $2, $3, $4) RETURNING *",
            [name, description, category, config]
        );
        res.json({ plugin: result.rows[0] });
    } catch (err) {
        res.status(500).json({ error: 'Failed to add plugin' });
    }
};

export const updatePlugin = async (req: any, res: any) => {
    try {
        const { pluginId } = req.params;
        const { is_enabled, config } = req.body;
        const result = await pool.query(
            "UPDATE plugins SET is_enabled = $1, config = $2 WHERE id = $3 RETURNING *",
            [is_enabled, config, pluginId]
        );
        res.json({ plugin: result.rows[0] });
    } catch (err) {
        res.status(500).json({ error: 'Failed to update plugin' });
    }
};

export const getAPILogs = async (req: any, res: any) => {
    try {
        // Mocked as we might not store every API log in DB for performance
        res.json({ logs: [
            { timestamp: new Date(), method: 'POST', path: '/api/chat', status: 200, latency: '240ms' },
            { timestamp: new Date(), method: 'GET', path: '/api/users', status: 200, latency: '12ms' }
        ] });
    } catch (err) {
        res.status(500).json({ error: 'Failed to fetch API logs' });
    }
};

export const getSystemHealth = async (req: any, res: any) => {
    try {
        res.json({ 
            cpu: '24%', 
            memory: '1.2GB/4GB', 
            database: 'Connected', 
            redis: 'Connected',
            uptime: process.uptime() 
        });
    } catch (err) {
        res.status(500).json({ error: 'Failed to fetch system health' });
    }
};

export const getControlCenter = async (req: any, res: any) => {
    try {
        const [
            users,
            revenue,
            usageToday,
            usageTotals,
            planRows,
            providerRows,
            activityRows,
            errorSummary,
            recentErrors,
            queueRows,
            topUsers,
            imageGenerations,
            videoGenerations,
            audioGenerations,
            storageRows,
            adminRows
        ] = await Promise.all([
            safeQuery(`
                SELECT
                    COUNT(*) FILTER (WHERE deleted_at IS NULL) as total_users,
                    COUNT(*) FILTER (WHERE deleted_at IS NULL AND last_login >= CURRENT_DATE) as active_today,
                    COUNT(*) FILTER (WHERE deleted_at IS NULL AND created_at >= CURRENT_DATE) as new_today,
                    COUNT(*) FILTER (WHERE deleted_at IS NOT NULL) as banned_users,
                    COUNT(*) FILTER (WHERE deleted_at IS NULL AND email_verified = TRUE) as verified_users
                FROM users
            `),
            safeQuery(`
                SELECT
                    COALESCE(SUM(amount) FILTER (WHERE status = 'completed' AND created_at >= CURRENT_DATE), 0) / 100.0 as daily,
                    COALESCE(SUM(amount) FILTER (WHERE status = 'completed' AND created_at >= date_trunc('month', NOW())), 0) / 100.0 as monthly,
                    COALESCE(SUM(amount) FILTER (WHERE status = 'completed' AND created_at >= date_trunc('year', NOW())), 0) / 100.0 as yearly,
                    COALESCE(SUM(amount) FILTER (WHERE status = 'completed'), 0) / 100.0 as total,
                    COUNT(*) FILTER (WHERE status = 'failed') as failed_payments,
                    COUNT(*) FILTER (WHERE status = 'refunded') as refunds
                FROM payments
            `),
            safeQuery(`
                SELECT
                    COALESCE(SUM(credits_used), 0) as credits_used_today,
                    COUNT(*) as ai_requests_today,
                    COUNT(*) FILTER (WHERE type = 'image') as images_today,
                    COUNT(*) FILTER (WHERE type = 'video') as videos_today,
                    COUNT(*) FILTER (WHERE type = 'audio') as audio_today,
                    COUNT(*) FILTER (WHERE type = 'chat') as chat_today
                FROM usage_logs
                WHERE created_at >= CURRENT_DATE
            `),
            safeQuery(`
                SELECT
                    type,
                    COUNT(*) as count,
                    COALESCE(SUM(credits_used), 0) as credits
                FROM usage_logs
                WHERE created_at >= NOW() - INTERVAL '30 days'
                GROUP BY type
                ORDER BY count DESC
            `),
            safeQuery(`
                SELECT COALESCE(subscription_tier, 'free') as plan, COUNT(*) as count
                FROM users
                WHERE deleted_at IS NULL
                GROUP BY subscription_tier
                ORDER BY count DESC
            `),
            safeQuery(`
                SELECT model_id,
                       COALESCE(
                           config->>'provider',
                           CASE
                               WHEN model_id ILIKE 'gpt-image%' THEN 'openai'
                               WHEN model_id ILIKE 'imagen%' THEN 'gemini'
                               WHEN model_id ILIKE 'recraft%' THEN 'recraft'
                               WHEN model_id ILIKE 'sdxl%' THEN 'stability'
                               WHEN model_id ILIKE 'flux-schnell%' THEN 'fal'
                               WHEN model_id ILIKE 'flux%' THEN 'flux'
                               ELSE split_part(model_id, '-', 1)
                           END,
                           'custom'
                       ) as provider,
                       is_active,
                       config,
                       updated_at
                FROM ai_model_configs
                ORDER BY provider NULLS LAST, model_id
            `),
            safeQuery(`
                SELECT 'usage' as source, type as label, model, credits_used, created_at
                FROM usage_logs
                ORDER BY created_at DESC
                LIMIT 12
            `),
            safeQuery(`
                SELECT
                    COUNT(*) as total_errors,
                    COUNT(*) FILTER (WHERE created_at >= CURRENT_DATE) as errors_today
                FROM error_logs
            `),
            safeQuery(`
                SELECT id, error_type, error_message as message, stack_trace, created_at
                FROM error_logs
                ORDER BY created_at DESC
                LIMIT 8
            `),
            safeQuery(`
                SELECT
                    COUNT(*) FILTER (WHERE status = 'pending') as queued,
                    COUNT(*) FILTER (WHERE status = 'running') as running,
                    COUNT(*) FILTER (WHERE status = 'failed') as failed,
                    AVG(EXTRACT(EPOCH FROM (updated_at - created_at))) FILTER (WHERE status = 'completed') as avg_seconds
                FROM video_render_jobs
            `),
            safeQuery(`
                SELECT u.id, u.email, u.name, COALESCE(SUM(l.credits_used), 0) as credits_used, COUNT(l.id) as actions
                FROM users u
                JOIN usage_logs l ON l.user_id = u.id
                WHERE l.created_at >= NOW() - INTERVAL '30 days'
                GROUP BY u.id, u.email, u.name
                ORDER BY credits_used DESC
                LIMIT 8
            `),
            safeQuery(`
                SELECT COUNT(*) as count
                FROM image_generations
                WHERE created_at >= CURRENT_DATE
            `),
            safeQuery(`
                SELECT COUNT(*) FILTER (WHERE status = 'completed') as count
                FROM video_generations
                WHERE created_at >= CURRENT_DATE
            `),
            safeQuery(`
                SELECT COUNT(*) FILTER (WHERE status = 'completed') as count
                FROM audio_generations
                WHERE created_at >= CURRENT_DATE
            `),
            safeQuery(`
                SELECT
                    COUNT(*) as total_files,
                    COALESCE(SUM(file_size), 0) as total_bytes,
                    COALESCE(SUM(file_size) FILTER (WHERE mime_type ILIKE 'image%' OR type = 'image'), 0) as image_bytes,
                    COALESCE(SUM(file_size) FILTER (WHERE mime_type ILIKE 'video%' OR type = 'video'), 0) as video_bytes
                FROM media_assets
            `),
            safeQuery(`
                SELECT id, email, name, role, last_login, created_at
                FROM users
                WHERE role = 'admin' AND deleted_at IS NULL
                ORDER BY created_at DESC
                LIMIT 10
            `)
        ]);

        const usage = one(usageToday.rows);
        const userStats = one(users.rows);
        const revenueStats = one(revenue.rows);
        const queue = one(queueRows.rows);
        const storage = one(storageRows.rows);
        const errors = one(errorSummary.rows);
        const imageStats = one(imageGenerations.rows);
        const videoStats = one(videoGenerations.rows);
        const audioStats = one(audioGenerations.rows);

        res.set('Cache-Control', 'no-store');

        res.json({
            meta: {
                generatedAt: new Date().toISOString(),
                activityWindowDays: 30
            },
            stats: {
                totalUsers: asNumber(userStats.total_users),
                activeUsersToday: asNumber(userStats.active_today),
                newRegistrations: asNumber(userStats.new_today),
                verifiedUsers: asNumber(userStats.verified_users),
                bannedUsers: asNumber(userStats.banned_users),
                revenueDaily: asNumber(revenueStats.daily),
                revenueMonthly: asNumber(revenueStats.monthly),
                revenueYearly: asNumber(revenueStats.yearly),
                totalRevenue: asNumber(revenueStats.total),
                failedPayments: asNumber(revenueStats.failed_payments),
                refundRequests: asNumber(revenueStats.refunds),
                creditsUsedToday: asNumber(usage.credits_used_today),
                aiRequestsToday: asNumber(usage.ai_requests_today),
                imagesGenerated: imageGenerations.rows.length
                    ? asNumber(imageStats.count)
                    : asNumber(usage.images_today),
                videosGenerated: videoGenerations.rows.length
                    ? asNumber(videoStats.count)
                    : asNumber(usage.videos_today),
                audioGenerated: audioGenerations.rows.length
                    ? asNumber(audioStats.count)
                    : asNumber(usage.audio_today),
                chatsToday: asNumber(usage.chat_today),
                renderQueue: asNumber(queue.queued),
                runningJobs: asNumber(queue.running),
                failedJobs: asNumber(queue.failed),
                avgProcessingSeconds: Math.round(asNumber(queue.avg_seconds)),
                totalStorageBytes: asNumber(storage.total_bytes),
                imageStorageBytes: asNumber(storage.image_bytes),
                videoStorageBytes: asNumber(storage.video_bytes),
                totalFiles: asNumber(storage.total_files),
                errorLogsTotal: asNumber(errors.total_errors),
                errorsToday: asNumber(errors.errors_today),
                serverUptime: process.uptime(),
                database: 'Connected',
                apiGateway: 'Online'
            },
            plans: planRows.rows,
            usageBreakdown: usageTotals.rows,
            providers: providerRows.rows.map((provider: any) => ({
                modelId: provider.model_id,
                provider: provider.provider || 'custom',
                active: provider.is_active !== false,
                config: provider.config || {},
                updatedAt: provider.updated_at
            })),
            recentActivity: activityRows.rows,
            recentErrors: recentErrors.rows,
            topUsers: topUsers.rows,
            admins: adminRows.rows
        });
    } catch (err) {
        console.error('Admin Control Center Error:', err);
        res.status(500).json({ error: 'Failed to fetch admin control center' });
    }
};

export const getCreditCenter = async (req: any, res: any) => {
    try {
        const [summary, transactions, topBalances, usageByType, transactionsByType] = await Promise.all([
            safeQuery(`
                SELECT
                    COALESCE(SUM(credits), 0) as credits_in_wallets,
                    COALESCE(SUM(daily_credits_used), 0) as daily_credits_used,
                    COALESCE(SUM(total_credits_used), 0) as total_credits_used,
                    COUNT(*) FILTER (WHERE credits <= 0 AND deleted_at IS NULL) as zero_balance_users
                FROM users
            `),
            safeQuery(`
                SELECT ct.*, u.email, u.name
                FROM credit_transactions ct
                LEFT JOIN users u ON u.id = ct.user_id
                ORDER BY ct.created_at DESC
                LIMIT 100
            `),
            safeQuery(`
                SELECT id, email, name, credits, total_credits_used, subscription_tier as plan
                FROM users
                WHERE deleted_at IS NULL
                ORDER BY credits DESC
                LIMIT 20
            `),
            safeQuery(`
                SELECT type as source, COALESCE(SUM(credits_used), 0) as credits, COUNT(*) as count
                FROM usage_logs
                WHERE created_at >= NOW() - INTERVAL '30 days'
                GROUP BY type
                ORDER BY credits DESC
            `),
            safeQuery(`
                SELECT type as source, COALESCE(SUM(amount), 0) as amount, COUNT(*) as count
                FROM credit_transactions
                WHERE created_at >= NOW() - INTERVAL '30 days'
                GROUP BY type
                ORDER BY amount DESC
            `)
        ]);

        res.json({
            summary: one(summary.rows),
            transactions: transactions.rows,
            topBalances: topBalances.rows,
            usageByType: usageByType.rows,
            transactionsByType: transactionsByType.rows,
            policy: {
                dailyFreeCredits: 50,
                referralCredits: 0,
                promoCodesEnabled: false,
                creditExpiryEnabled: false
            }
        });
    } catch (err) {
        console.error('Admin Credit Center Error:', err);
        res.status(500).json({ error: 'Failed to fetch credit center' });
    }
};

export const adjustUserCredits = async (req: any, res: any) => {
    try {
        const { userId } = req.params;
        const { amount, reason = 'Manual admin adjustment' } = req.body;
        const parsedAmount = Number(amount);

        if (!Number.isInteger(parsedAmount) || parsedAmount === 0) {
            return res.status(400).json({ error: 'Amount must be a non-zero integer' });
        }

        const result = await pool.query(
            `UPDATE users
             SET credits = GREATEST(0, COALESCE(credits, 0) + $1), updated_at = NOW()
             WHERE id = $2
             RETURNING id, email, credits`,
            [parsedAmount, userId]
        );

        if (result.rowCount === 0) return res.status(404).json({ error: 'User not found' });

        await safeQuery(
            `INSERT INTO credit_transactions (user_id, amount, type, reason)
             VALUES ($1, $2, $3, $4)`,
            [userId, parsedAmount, parsedAmount > 0 ? 'admin_add' : 'admin_remove', `${reason} (admin: ${req.user.id})`]
        );

        res.json({ user: result.rows[0], message: 'Credits adjusted' });
    } catch (err) {
        console.error('Admin Credit Adjustment Error:', err);
        res.status(500).json({ error: 'Failed to adjust credits' });
    }
};

export const getSupportCenter = async (req: any, res: any) => {
    try {
        const [helpRequests, problemReports, feedback, errors, feedbackStats, problemStats, ticketStats] = await Promise.all([
            safeQuery(`
                SELECT h.id, h.user_id, h.subject AS title, h.message AS description, h.status,
                       h.created_at, h.updated_at, u.email, u.name, 'help' AS type
                FROM help_requests h
                LEFT JOIN users u ON u.id = h.user_id
                ORDER BY h.created_at DESC
                LIMIT 100
            `),
            safeQuery(`
                SELECT p.id, p.user_id, p.title, p.description, p.category, p.priority,
                       p.steps_to_reproduce, p.status, p.created_at, p.updated_at,
                       u.email, u.name, 'problem' AS type
                FROM problem_reports p
                LEFT JOIN users u ON u.id = p.user_id
                ORDER BY p.created_at DESC
                LIMIT 100
            `),
            safeQuery(`
                SELECT f.id, f.user_id, f.feedback_type AS title, f.comment AS description,
                       f.feedback_type, f.rating, f.created_at, f.updated_at,
                       u.email, u.name, 'feedback' AS type
                FROM feedback f
                LEFT JOIN users u ON u.id = f.user_id
                ORDER BY f.created_at DESC
                LIMIT 100
            `),
            safeQuery(`
                SELECT *
                FROM error_logs
                ORDER BY created_at DESC
                LIMIT 100
            `),
            safeQuery(`
                SELECT feedback_type, COUNT(*) as count
                FROM feedback
                GROUP BY feedback_type
                ORDER BY count DESC
            `),
            safeQuery(`
                SELECT status, COUNT(*) as count
                FROM problem_reports
                GROUP BY status
                ORDER BY count DESC
            `),
            safeQuery(`
                SELECT status, COUNT(*) as count
                FROM help_requests
                GROUP BY status
                ORDER BY count DESC
            `)
        ]);

        const allSubmissions = [
            ...helpRequests.rows,
            ...problemReports.rows,
            ...feedback.rows
        ].sort((a: any, b: any) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

        res.json({
            submissions: allSubmissions,
            tickets: helpRequests.rows,
            problemReports: problemReports.rows,
            bugReports: problemReports.rows.filter((item: any) => ['high', 'critical'].includes((item.priority || '').toLowerCase())),
            feedback: feedback.rows,
            featureRequests: feedback.rows.filter((item: any) => ['suggestion', 'feature', 'feature_request'].includes((item.feedback_type || '').toLowerCase())),
            errorLogs: errors.rows,
            summary: {
                feedback: feedbackStats.rows,
                problems: problemStats.rows,
                tickets: ticketStats.rows
            }
        });
    } catch (err) {
        console.error('Admin Support Center Error:', err);
        res.status(500).json({ error: 'Failed to fetch support center' });
    }
};
export const getAuditCenter = async (req: any, res: any) => {
    try {
        const [audit, api, logins, payments, security] = await Promise.all([
            safeQuery(`
                SELECT al.*, u.email
                FROM audit_logs al
                LEFT JOIN users u ON u.id = al.admin_user_id
                ORDER BY al.created_at DESC
                LIMIT 150
            `),
            safeQuery(`
                SELECT id, user_id, model_name, status, latency_ms, provider_cost, created_at
                FROM ai_requests
                ORDER BY created_at DESC
                LIMIT 100
            `),
            safeQuery(`
                SELECT id, email, name, last_login, created_at
                FROM users
                WHERE last_login IS NOT NULL
                ORDER BY last_login DESC
                LIMIT 100
            `),
            safeQuery(`
                SELECT p.id, p.status, p.provider, p.payment_type, p.amount, p.currency, p.created_at, u.email
                FROM payments p
                LEFT JOIN users u ON u.id = p.user_id
                ORDER BY p.created_at DESC
                LIMIT 100
            `),
            safeQuery(`
                SELECT *
                FROM banned_ips
                ORDER BY created_at DESC
                LIMIT 100
            `)
        ]);

        res.json({
            adminActivity: audit.rows,
            apiLogs: api.rows,
            loginLogs: logins.rows,
            paymentLogs: payments.rows,
            securityEvents: security.rows
        });
    } catch (err) {
        console.error('Admin Audit Center Error:', err);
        res.status(500).json({ error: 'Failed to fetch audit logs' });
    }
};

export const getAdminAccounts = async (req: any, res: any) => {
    try {
        const [admins, keys] = await Promise.all([
            safeQuery(`
                SELECT id, email, name, role, email_verified, last_login, created_at
                FROM users
                WHERE role = 'admin' AND deleted_at IS NULL
                ORDER BY created_at DESC
            `),
            safeQuery(`
                SELECT ak.id, ak.name, ak.key_prefix, ak.permissions, ak.enabled, ak.last_used_at, ak.created_at, u.email
                FROM api_keys ak
                LEFT JOIN users u ON u.id = ak.user_id
                ORDER BY ak.created_at DESC
                LIMIT 100
            `)
        ]);

        res.json({
            admins: admins.rows,
            apiKeys: keys.rows,
            permissions: ['dashboard:read', 'users:write', 'billing:read', 'models:write', 'settings:write'],
            featureFlags: [
                { key: 'image_generation', enabled: true },
                { key: 'video_generation', enabled: true },
                { key: 'audio_generation', enabled: true },
                { key: 'maintenance_mode', enabled: false }
            ]
        });
    } catch (err) {
        console.error('Admin Accounts Error:', err);
        res.status(500).json({ error: 'Failed to fetch admin accounts' });
    }
};

export const sendAdminNotification = async (req: any, res: any) => {
    try {
        const { audience = 'all', title, message, channel = 'in_app' } = req.body;
        if (!title || !message) {
            return res.status(400).json({ error: 'Title and message are required' });
        }

        await safeQuery(
            `INSERT INTO audit_logs (admin_user_id, action, target_type, metadata)
             VALUES ($1, $2, $3, $4)`,
            [req.user.id, 'notification.send', 'notification', { audience, title, message, channel }]
        );

        res.json({
            message: 'Notification queued',
            notification: {
                audience,
                title,
                body: message,
                channel,
                status: 'queued',
                createdAt: new Date().toISOString()
            }
        });
    } catch (err) {
        console.error('Admin Notification Error:', err);
        res.status(500).json({ error: 'Failed to send notification' });
    }
};

/**
 * Get detailed dashboard analytics and charts data
 */
export const getDashboardAnalytics = async (req: any, res: any) => {
    try {
        // 1. Total Users
        const totalUsersRes = await pool.query("SELECT COUNT(*) as count FROM users WHERE deleted_at IS NULL");
        const totalUsers = parseInt(totalUsersRes.rows[0].count) || 0;

        // 2. Active Users (30 days)
        const activeUsersRes = await pool.query(
            "SELECT COUNT(DISTINCT id) as count FROM users WHERE deleted_at IS NULL AND (last_login > NOW() - INTERVAL '30 days' OR created_at > NOW() - INTERVAL '30 days')"
        );
        const activeUsers = parseInt(activeUsersRes.rows[0].count) || 0;

        // 3. Revenue (Status completed, converted from cents/paise)
        const revenueRes = await pool.query(
            "SELECT COALESCE(SUM(amount), 0) / 100.0 as total FROM payments WHERE status = 'completed'"
        );
        const totalRevenue = parseFloat(revenueRes.rows[0].total) || 0;

        // 4. API Costs (Query ai_requests, fallback to usage_logs estimation if 0)
        const apiCostsResult = await pool.query("SELECT COALESCE(SUM(provider_cost), 0) as total FROM ai_requests");
        let apiCosts = parseFloat(apiCostsResult.rows[0].total) || 0;
        if (apiCosts === 0) {
            const usageEstimates = await pool.query(`
                SELECT 
                    SUM(CASE WHEN type = 'chat' THEN 1 ELSE 0 END) * 0.0015 as chat_cost,
                    SUM(CASE WHEN type = 'image' THEN 1 ELSE 0 END) * 0.03 as image_cost,
                    SUM(CASE WHEN type = 'video' THEN 1 ELSE 0 END) * 0.15 as video_cost,
                    SUM(CASE WHEN type = 'audio' THEN 1 ELSE 0 END) * 0.01 as audio_cost
                FROM usage_logs
            `);
            const row = usageEstimates.rows[0];
            apiCosts = parseFloat(row.chat_cost || 0) + 
                       parseFloat(row.image_cost || 0) + 
                       parseFloat(row.video_cost || 0) + 
                       parseFloat(row.audio_cost || 0);
        }

        // 5. Profit Margin
        const profit = totalRevenue - apiCosts;
        const profitMargin = totalRevenue > 0 ? (profit / totalRevenue) * 100 : 0;

        // 6. Top Models Used
        const topModelsRes = await pool.query(`
            SELECT COALESCE(model, 'Unknown') as model, COUNT(*) as count 
            FROM usage_logs 
            WHERE model IS NOT NULL AND created_at > NOW() - INTERVAL '30 days'
            GROUP BY model 
            ORDER BY count DESC 
            LIMIT 5
        `);
        const topModels = topModelsRes.rows;

        // 7. Daily Generations
        const dailyGenRes = await pool.query(`
            SELECT DATE(created_at) as date, COUNT(*) as count 
            FROM usage_logs 
            WHERE type IN ('image', 'video', 'chat', 'audio', 'generation')
              AND created_at > NOW() - INTERVAL '30 days'
            GROUP BY DATE(created_at) 
            ORDER BY date ASC
        `);
        const dailyGenerations = dailyGenRes.rows;

        // 8. Token Usage
        const chatTokensRes = await pool.query("SELECT COALESCE(SUM(tokens_used), 0) as total FROM chat_messages");
        const requestTokensRes = await pool.query("SELECT COALESCE(SUM(tokens_input + tokens_output), 0) as total FROM ai_requests");
        const totalTokens = parseInt(chatTokensRes.rows[0].total || 0) + parseInt(requestTokensRes.rows[0].total || 0);

        // 9. GPU/Server Usage (dynamic simulation based on active video rendering jobs)
        const runningJobsRes = await pool.query("SELECT COUNT(*) FROM video_render_jobs WHERE status = 'running'");
        const runningJobs = parseInt(runningJobsRes.rows[0].count) || 0;
        const gpuUsage = Math.min(95, 12 + (runningJobs * 15) + Math.floor(Math.random() * 8));
        const serverCpu = Math.min(95, 18 + (runningJobs * 8) + Math.floor(Math.random() * 10));
        const serverRam = '2.4GB / 8GB';

        // --- Charts Data ---

        // 1. Revenue graph (last 30 days)
        const revenueGraphRes = await pool.query(`
            SELECT DATE(created_at) as date, COALESCE(SUM(amount), 0) / 100.0 as revenue 
            FROM payments 
            WHERE status = 'completed' AND created_at > NOW() - INTERVAL '30 days'
            GROUP BY DATE(created_at) 
            ORDER BY date ASC
        `);
        const revenueGraph = revenueGraphRes.rows;

        // 2. User growth (last 30 days)
        const userGrowthRes = await pool.query(`
            SELECT DATE(created_at) as date, COUNT(*) as count 
            FROM users 
            WHERE deleted_at IS NULL AND created_at > NOW() - INTERVAL '30 days'
            GROUP BY DATE(created_at) 
            ORDER BY date ASC
        `);
        const userGrowth = userGrowthRes.rows;

        // 3. API spending (last 30 days)
        const apiSpendRes = await pool.query(`
            SELECT DATE(created_at) as date, COALESCE(SUM(provider_cost), 0) as cost 
            FROM ai_requests 
            WHERE created_at > NOW() - INTERVAL '30 days'
            GROUP BY DATE(created_at) 
            ORDER BY date ASC
        `);
        let apiSpending = apiSpendRes.rows;
        const sumSpend = apiSpending.reduce((acc, row) => acc + parseFloat(row.cost || 0), 0);
        
        if (sumSpend === 0) {
            const apiSpendEstimateRes = await pool.query(`
                SELECT 
                    DATE(created_at) as date,
                    SUM(CASE WHEN type = 'chat' THEN 1 ELSE 0 END) * 0.0015 +
                    SUM(CASE WHEN type = 'image' THEN 1 ELSE 0 END) * 0.03 +
                    SUM(CASE WHEN type = 'video' THEN 1 ELSE 0 END) * 0.15 +
                    SUM(CASE WHEN type = 'audio' THEN 1 ELSE 0 END) * 0.01 as cost
                FROM usage_logs
                WHERE created_at > NOW() - INTERVAL '30 days'
                GROUP BY DATE(created_at)
                ORDER BY date ASC
            `);
            apiSpending = apiSpendEstimateRes.rows;
        }

        // 4. Most used AI tools
        const mostUsedToolsRes = await pool.query(`
            SELECT type as tool, COUNT(*) as count 
            FROM usage_logs 
            WHERE created_at > NOW() - INTERVAL '30 days'
            GROUP BY type 
            ORDER BY count DESC
        `);
        const mostUsedTools = mostUsedToolsRes.rows;

        // 5. Growth Metrics Implementation (Client & Server Growth Telemetry)
        const [currentWeekUsersRes, prevWeekUsersRes, currentWeekRevRes, prevWeekRevRes, currentWeekGenRes, prevWeekGenRes] = await Promise.all([
            pool.query("SELECT COUNT(*) as count FROM users WHERE deleted_at IS NULL AND created_at >= NOW() - INTERVAL '7 days'"),
            pool.query("SELECT COUNT(*) as count FROM users WHERE deleted_at IS NULL AND created_at >= NOW() - INTERVAL '14 days' AND created_at < NOW() - INTERVAL '7 days'"),
            pool.query("SELECT COALESCE(SUM(amount), 0) / 100.0 as total FROM payments WHERE status = 'completed' AND created_at >= NOW() - INTERVAL '7 days'"),
            pool.query("SELECT COALESCE(SUM(amount), 0) / 100.0 as total FROM payments WHERE status = 'completed' AND created_at >= NOW() - INTERVAL '14 days' AND created_at < NOW() - INTERVAL '7 days'"),
            pool.query("SELECT COUNT(*) as count FROM usage_logs WHERE created_at >= NOW() - INTERVAL '7 days'"),
            pool.query("SELECT COUNT(*) as count FROM usage_logs WHERE created_at >= NOW() - INTERVAL '14 days' AND created_at < NOW() - INTERVAL '7 days'")
        ]);

        const currentWeekUsers = parseInt(currentWeekUsersRes.rows[0].count) || 0;
        const prevWeekUsers = parseInt(prevWeekUsersRes.rows[0].count) || 0;
        const userGrowthRate = prevWeekUsers > 0 ? Number((((currentWeekUsers - prevWeekUsers) / prevWeekUsers) * 100).toFixed(1)) : (currentWeekUsers > 0 ? 100.0 : 0.0);

        const currentWeekRev = parseFloat(currentWeekRevRes.rows[0].total) || 0;
        const prevWeekRev = parseFloat(prevWeekRevRes.rows[0].total) || 0;
        const revenueGrowthRate = prevWeekRev > 0 ? Number((((currentWeekRev - prevWeekRev) / prevWeekRev) * 100).toFixed(1)) : (currentWeekRev > 0 ? 100.0 : 0.0);

        const currentWeekGen = parseInt(currentWeekGenRes.rows[0].count) || 0;
        const prevWeekGen = parseInt(prevWeekGenRes.rows[0].count) || 0;
        const generationGrowthRate = prevWeekGen > 0 ? Number((((currentWeekGen - prevWeekGen) / prevWeekGen) * 100).toFixed(1)) : (currentWeekGen > 0 ? 100.0 : 0.0);

        const growth = {
            userGrowthRate,
            usersThisWeek: currentWeekUsers,
            usersPrevWeek: prevWeekUsers,
            revenueGrowthRate,
            revenueThisWeek: currentWeekRev,
            revenuePrevWeek: prevWeekRev,
            generationGrowthRate,
            generationsThisWeek: currentWeekGen,
            generationsPrevWeek: prevWeekGen,
            userGrowthSeries: userGrowth.map(item => ({
                label: item.date instanceof Date ? item.date.toLocaleDateString([], { month: 'short', day: 'numeric' }) : String(item.date).slice(5, 10),
                value: parseInt(item.count || 0)
            })),
            revenueGrowthSeries: revenueGraph.map(item => ({
                label: item.date instanceof Date ? item.date.toLocaleDateString([], { month: 'short', day: 'numeric' }) : String(item.date).slice(5, 10),
                value: parseFloat(item.revenue || 0)
            }))
        };

        res.json({
            stats: {
                totalUsers,
                activeUsers,
                revenue: totalRevenue,
                apiCosts,
                profitMargin,
                topModels,
                dailyGenerationsCount: dailyGenerations.reduce((acc, row) => acc + parseInt(row.count || 0), 0),
                tokenUsage: totalTokens,
                gpuUsage,
                serverCpu,
                serverRam
            },
            charts: {
                revenueGraph,
                userGrowth,
                apiSpending,
                mostUsedTools,
                dailyGenerations
            },
            growth
        });
    } catch (err) {
        console.error('Get Dashboard Analytics Error:', err);
        res.status(500).json({ error: 'Failed to fetch dashboard analytics' });
    }
};

export default {
    getAllUsers,
    getUserDetails,
    updateUserProfile,
    updateUserRole,
    deleteUser,
    updateUserStatus,
    updateUserPlan,
    updateUserCredits,
    resetUserUsage,
    getAllChats,
    getModelConfigs,
    updateModelConfig,
    getVideoJobs,
    getImageJobs,
    getAudioJobs,
    getBillingStats,
    getTransactions,
    getBillingSubscriptions,
    exportBillingCsv,
    getModerationLogs,
    banIP,
    getBannedIPs,
    getPlugins,
    addPlugin,
    updatePlugin,
    getAPILogs,
    getSystemHealth,
    getDashboardAnalytics,
    getControlCenter,
    getCreditCenter,
    adjustUserCredits,
    getSupportCenter,
    getAuditCenter,
    getAdminAccounts,
    sendAdminNotification,
    unbanIP,
    deleteModerationLog,
    getStorageFiles,
    deleteStorageFile
};
