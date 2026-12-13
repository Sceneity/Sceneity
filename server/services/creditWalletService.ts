import pool from '../config/db.js';
import { getRequiredTier, getTierOrder, PRICING_TIERS } from '../config/pricing.js';

const PAYG_SOURCE = 'payg';

export const normalizeCreditService = (value: any) => {
    const service = String(value || '').trim().toLowerCase().replace(/[\s-]+/g, '_');
    if (!service) return null;
    if (service.includes('chat_premium') || service.includes('premium_chat')) return 'chat_premium';
    if (service === 'chat' || service.includes('chat_standard') || service.includes('text')) return 'chat';
    if (service.includes('image')) return 'image_generation';
    if (service.includes('video') || service.includes('vfx') || service.includes('broll')) return 'video_generation';
    if (service.includes('audio') || service.includes('music') || service.includes('voice') || service.includes('sound') || service.includes('tts')) return 'audio_generation';
    return service;
};

export const inferCreditService = (reason: any, explicitService = null) => {
    if (explicitService) return normalizeCreditService(explicitService);
    return normalizeCreditService(reason);
};

const isGrantActive = (grant: any, now = Date.now()) => (
    grant.status === 'active'
    && Number(grant.credits_remaining || 0) > 0
    && (!grant.expires_at || new Date(grant.expires_at).getTime() > now)
);

const grantMatchesService = (grant: any, service: any) => {
    const grantService = normalizeCreditService(grant.service);
    if (!grantService) return true;
    return Boolean(service) && grantService === normalizeCreditService(service);
};

const sourcePriority = { free: 0, subscription: 1, payg: 2, addon: 3, legacy: 4 };

const sortGrantsForConsumption = (left: any, right: any) => {
    const leftExpiry = left.expires_at ? new Date(left.expires_at).getTime() : Number.MAX_SAFE_INTEGER;
    const rightExpiry = right.expires_at ? new Date(right.expires_at).getTime() : Number.MAX_SAFE_INTEGER;
    if (leftExpiry !== rightExpiry) return leftExpiry - rightExpiry;
    return ((sourcePriority as Record<string, number>)[left.source] ?? 10) - ((sourcePriority as Record<string, number>)[right.source] ?? 10);
};

export const getCreditAvailability = async (userId: any, requestedService: any = null, db = pool) => {
    await ensureDailyFreeCredits(db, userId);
    const userResult = await db.query(
        'SELECT credits, role, subscription_tier FROM users WHERE id = $1',
        [userId]
    );
    const user = userResult.rows[0];
    if (!user) return { exists: false, available: 0, walletCredits: 0, service: normalizeCreditService(requestedService) };
    if (user.role === 'admin' || user.subscription_tier === 'admin') {
        return { exists: true, unlimited: true, available: Number.MAX_SAFE_INTEGER, walletCredits: -1, service: normalizeCreditService(requestedService) };
    }

    const grantsResult = await db.query(
        `SELECT id, source, service, credits_granted, credits_remaining, status, expires_at, metadata
         FROM credit_grants
         WHERE user_id = $1 AND status = 'active' AND credits_remaining > 0`,
        [userId]
    );
    const service = normalizeCreditService(requestedService);
    const activeGrants = grantsResult.rows.filter((grant) => isGrantActive(grant));
    const trackedRemaining = activeGrants.reduce((sum, grant) => sum + Number(grant.credits_remaining || 0), 0);
    const eligibleTracked = activeGrants
        .filter((grant) => grantMatchesService(grant, service))
        .reduce((sum, grant) => sum + Number(grant.credits_remaining || 0), 0);
    const walletCredits = Math.max(0, Number(user.credits || 0));
    const untrackedCredits = Math.max(0, walletCredits - trackedRemaining);
    const available = Math.min(walletCredits, eligibleTracked + untrackedCredits);

    return {
        exists: true,
        unlimited: false,
        available,
        walletCredits,
        trackedRemaining,
        eligibleTracked,
        untrackedCredits,
        restrictedCredits: Math.max(0, trackedRemaining - eligibleTracked),
        service
    };
};

export const hasServiceCredits = async (userId: any, service: any, amount = 1, db = pool) => {
    const availability = await getCreditAvailability(userId, service, db);
    return availability.unlimited || availability.available >= Math.max(1, Number(amount) || 1);
};

export const hasPaygServiceAccess = async (userId: any, service: any, amount = 1, db = pool) => {
    const normalizedService = normalizeCreditService(service);
    const result = await db.query(
        `SELECT COALESCE(SUM(credits_remaining), 0)::bigint AS available
         FROM credit_grants
         WHERE user_id = $1 AND source = 'payg' AND service = $2
           AND status = 'active' AND credits_remaining > 0
           AND (expires_at IS NULL OR expires_at > NOW())`,
        [userId, normalizedService]
    );
    return Number(result.rows[0]?.available || 0) >= Math.max(1, Number(amount) || 1);
};

export const hasPremiumApiAccess = async (userId: any, modelId: any, amount = 1, db = pool) => {
    const requiredTier = getRequiredTier(modelId);
    if (getTierOrder(requiredTier) > getTierOrder('pro')) return false;
    return hasPaygServiceAccess(userId, 'chat_premium', amount, db);
};

export const grantCreditBucket = async (db: any, {
    userId,
    amount,
    source,
    service = null,
    paymentId = null,
    subscriptionId = null,
    expiresAt = null,
    idempotencyKey,
    reason,
    metadata = {}
}: any) => {
    const credits = Math.max(0, Math.floor(Number(amount) || 0));
    if (!userId || credits <= 0 || !idempotencyKey) return { granted: false, credits: 0 };

    const grantResult = await db.query(
        `INSERT INTO credit_grants
            (user_id, payment_id, subscription_id, source, service, credits_granted, credits_remaining, expires_at, idempotency_key, metadata)
         VALUES ($1, $2, $3, $4, $5, $6, $6, $7, $8, $9::jsonb)
         ON CONFLICT (idempotency_key) DO NOTHING
         RETURNING *`,
        [userId, paymentId, subscriptionId, source, normalizeCreditService(service), credits, expiresAt, idempotencyKey, JSON.stringify(metadata || {})]
    );

    if (!grantResult.rowCount) return { granted: false, credits: 0, duplicate: true };
    const grant = grantResult.rows[0];

    await db.query(
        `UPDATE users SET credits = COALESCE(credits, 0) + $1, updated_at = NOW() WHERE id = $2`,
        [credits, userId]
    );
    await db.query(
        `INSERT INTO credit_transactions (user_id, amount, type, reason, grant_id, payment_id, service, metadata)
         VALUES ($1, $2, 'credit', $3, $4, $5, $6, $7::jsonb)`,
        [userId, credits, reason || `credit_grant:${source}`, grant.id, paymentId, normalizeCreditService(service), JSON.stringify(metadata || {})]
    );

    return { granted: true, credits, grant };
};

export const expireActiveSubscriptionCredits = async (db: any, userId: any) => {
    const grantsResult = await db.query(
        `SELECT id, credits_remaining
         FROM credit_grants
         WHERE user_id = $1 AND source = 'subscription' AND status = 'active' AND credits_remaining > 0
         FOR UPDATE`,
        [userId]
    );
    const expiredCredits = grantsResult.rows.reduce((sum: any, grant: any) => sum + Number(grant.credits_remaining || 0), 0);
    if (expiredCredits <= 0) return 0;

    await db.query(
        `UPDATE credit_grants
         SET credits_remaining = 0, status = 'expired', updated_at = NOW()
         WHERE id = ANY($1::uuid[])`,
        [grantsResult.rows.map((grant: any) => grant.id)]
    );
    await db.query(
        `UPDATE users SET credits = GREATEST(0, COALESCE(credits, 0) - $1), updated_at = NOW() WHERE id = $2`,
        [expiredCredits, userId]
    );
    return expiredCredits;
};

export const expireElapsedCreditGrants = async (db: any, userId: any) => {
    const grantsResult = await db.query(
        `SELECT id, credits_remaining
         FROM credit_grants
         WHERE user_id = $1 AND status = 'active' AND credits_remaining > 0
           AND expires_at IS NOT NULL AND expires_at <= NOW()
         FOR UPDATE`,
        [userId]
    );
    const expiredCredits = grantsResult.rows.reduce((sum: any, grant: any) => sum + Number(grant.credits_remaining || 0), 0);
    if (expiredCredits <= 0) return 0;

    await db.query(
        `UPDATE credit_grants
         SET credits_remaining = 0, status = 'expired', updated_at = NOW()
         WHERE id = ANY($1::uuid[])`,
        [grantsResult.rows.map((grant: any) => grant.id)]
    );
    await db.query(
        `UPDATE users SET credits = GREATEST(0, COALESCE(credits, 0) - $1), updated_at = NOW() WHERE id = $2`,
        [expiredCredits, userId]
    );
    return expiredCredits;
};

export const ensureDailyFreeCredits = async (db: any, userId: any, amount = (PRICING_TIERS.FREE?.dailyCredits || 100)) => {
    const dailyCredits = Math.max(0, Math.floor(Number(amount) || 0));
    if (!userId || dailyCredits <= 0) return { granted: false };
    const userResult = await db.query(
        `SELECT id, credits, subscription_tier, role, last_credit_reset
         FROM users WHERE id = $1 FOR UPDATE`,
        [userId]
    );
    const user = userResult.rows[0];
    if (!user || user.role === 'admin' || ![null, '', 'free'].includes(user.subscription_tier)) return { granted: false };

    await expireElapsedCreditGrants(db, userId);
    const day = new Date().toISOString().slice(0, 10);
    const adoptedKey = `free:${userId}:${day}:adopted`;
    const topupKey = `free:${userId}:${day}:topup`;
    const existing = await db.query(
        'SELECT id FROM credit_grants WHERE idempotency_key = ANY($1::varchar[]) LIMIT 1',
        [[adoptedKey, topupKey]]
    );
    if (existing.rowCount) return { granted: false, duplicate: true };

    const trackedResult = await db.query(
        `SELECT COALESCE(SUM(credits_remaining), 0)::bigint AS tracked
         FROM credit_grants
         WHERE user_id = $1 AND status = 'active' AND credits_remaining > 0
           AND (expires_at IS NULL OR expires_at > NOW())`,
        [userId]
    );
    const currentResult = await db.query('SELECT credits FROM users WHERE id = $1', [userId]);
    const tracked = Number(trackedResult.rows[0]?.tracked || 0);
    const walletCredits = Math.max(0, Number(currentResult.rows[0]?.credits || 0));
    const legacyCredits = Math.max(0, walletCredits - tracked);
    const adopted = Math.min(dailyCredits, legacyCredits);
    const nextReset = new Date();
    nextReset.setUTCHours(24, 0, 0, 0);

    if (adopted > 0) {
        await db.query(
            `INSERT INTO credit_grants
                (user_id, source, credits_granted, credits_remaining, expires_at, idempotency_key, metadata)
             VALUES ($1, 'free', $2, $2, $3, $4, $5::jsonb)
             ON CONFLICT (idempotency_key) DO NOTHING`,
            [userId, adopted, nextReset, adoptedKey, JSON.stringify({ day, adoptedFromLegacyWallet: true })]
        );
    }
    const topup = dailyCredits - adopted;
    if (topup > 0) {
        await grantCreditBucket(db, {
            userId, amount: topup, source: 'free', expiresAt: nextReset,
            idempotencyKey: topupKey, reason: 'free_daily_allowance', metadata: { day }
        });
    }
    await db.query(
        `UPDATE users SET daily_credits_used = 0, daily_images_used = 0, daily_messages_used = 0,
             last_credit_reset = NOW(), next_credit_reset_at = $1, updated_at = NOW()
         WHERE id = $2`,
        [nextReset, userId]
    );
    return { granted: topup > 0, adopted, topup, nextReset };
};

export const refreshDueSubscriptionCredits = async (db: any, userId: any) => {
    const dueResult = await db.query(
        `SELECT s.id, s.plan, s.plan_credits, s.current_period_end, u.next_credit_reset_at
         FROM subscriptions s
         JOIN users u ON u.id = s.user_id
         WHERE s.user_id = $1 AND s.status IN ('active', 'authenticated')
           AND (s.current_period_end IS NULL OR s.current_period_end > NOW())
           AND (u.next_credit_reset_at IS NULL OR u.next_credit_reset_at <= NOW())
         ORDER BY s.created_at DESC
         LIMIT 1
         FOR UPDATE OF s, u`,
        [userId]
    );
    if (!dueResult.rowCount) return { refreshed: false };

    const subscription = dueResult.rows[0];
    const cycleDate = subscription.next_credit_reset_at ? new Date(subscription.next_credit_reset_at) : new Date();
    const cycleKey = cycleDate.toISOString().slice(0, 7);
    const idempotencyKey = `subscription:${subscription.id}:credit-cycle:${cycleKey}`;
    const existing = await db.query('SELECT id FROM credit_grants WHERE idempotency_key = $1', [idempotencyKey]);
    const nextReset = new Date();
    nextReset.setUTCMonth(nextReset.getUTCMonth() + 1);
    const subscriptionEnd = subscription.current_period_end ? new Date(subscription.current_period_end) : null;
    const effectiveReset = subscriptionEnd && subscriptionEnd < nextReset ? subscriptionEnd : nextReset;

    if (existing.rowCount) {
        await db.query('UPDATE users SET next_credit_reset_at = $1 WHERE id = $2', [effectiveReset, userId]);
        return { refreshed: false, duplicate: true, nextReset: effectiveReset };
    }

    await expireActiveSubscriptionCredits(db, userId);
    const grant = await grantCreditBucket(db, {
        userId,
        amount: Number(subscription.plan_credits || 0),
        source: 'subscription',
        subscriptionId: subscription.id,
        expiresAt: effectiveReset,
        idempotencyKey,
        reason: `subscription_cycle:${String(subscription.plan || '').replace('_yearly', '')}`,
        metadata: { plan: subscription.plan, cycle: cycleKey }
    });
    await db.query('UPDATE users SET next_credit_reset_at = $1 WHERE id = $2', [effectiveReset, userId]);
    return { refreshed: grant.granted, grant, nextReset: effectiveReset };
};

export const consumeCredits = async (db: any, {
    userId,
    amount,
    reason = 'api_call',
    service: explicitService = null,
    model = null,
    metadata = {},
    idempotencyKey = null,
    isReservation = false
}: any) => {
    const credits = Math.max(0, Math.ceil(Number(amount) || 0));
    if (credits <= 0) return { success: true, remainingCredits: null, creditsCharged: 0 };
    const operationKey = String(idempotencyKey || '').trim().slice(0, 255) || null;
    if (operationKey) {
        await db.query('SELECT pg_advisory_xact_lock(hashtext($1))', [`credit:${userId}:${operationKey}`]);
        const existingCharge = await db.query(
            `SELECT ct.id, ct.amount, u.credits
             FROM credit_transactions ct
             JOIN users u ON u.id = ct.user_id
             WHERE ct.user_id = $1 AND ct.idempotency_key = $2 AND ct.type = 'debit'`,
            [userId, operationKey]
        );
        if (existingCharge.rowCount) {
            return {
                success: true, duplicate: true, creditsCharged: 0,
                originalCreditsCharged: Number(existingCharge.rows[0].amount || 0),
                remainingCredits: Number(existingCharge.rows[0].credits || 0),
                transactionId: existingCharge.rows[0].id
            };
        }
    }

    await ensureDailyFreeCredits(db, userId);
    await refreshDueSubscriptionCredits(db, userId);

    const userResult = await db.query(
        `SELECT id, credits, role, subscription_tier FROM users WHERE id = $1 FOR UPDATE`,
        [userId]
    );
    const user = userResult.rows[0];
    if (!user) return { success: false, error: 'User not found' };
    if (user.role === 'admin' || user.subscription_tier === 'admin') {
        return { success: true, remainingCredits: -1, creditsCharged: 0, admin: true };
    }

    await expireElapsedCreditGrants(db, userId);

    const service = inferCreditService(reason, explicitService);
    const grantsResult = await db.query(
        `SELECT id, source, service, credits_granted, credits_remaining, status, expires_at, metadata
         FROM credit_grants
         WHERE user_id = $1 AND status = 'active' AND credits_remaining > 0
           AND (expires_at IS NULL OR expires_at > NOW())
         FOR UPDATE`,
        [userId]
    );
    const activeGrants = grantsResult.rows.filter((grant: any) => isGrantActive(grant));
    const eligibleGrants = activeGrants.filter((grant: any) => grantMatchesService(grant, service)).sort((left: any, right: any) => {
        const leftExact = normalizeCreditService(left.service) === service ? 0 : 1;
        const rightExact = normalizeCreditService(right.service) === service ? 0 : 1;
        return leftExact !== rightExact ? leftExact - rightExact : sortGrantsForConsumption(left, right);
    });
    const trackedRemaining = activeGrants.reduce((sum: any, grant: any) => sum + Number(grant.credits_remaining || 0), 0);
    const eligibleTracked = eligibleGrants.reduce((sum: any, grant: any) => sum + Number(grant.credits_remaining || 0), 0);
    const walletCredits = Math.max(0, Number(user.credits || 0));
    const untrackedCredits = Math.max(0, walletCredits - trackedRemaining);
    const available = Math.min(walletCredits, eligibleTracked + untrackedCredits);

    if (available < credits) {
        return { success: false, error: 'Insufficient credits', creditsAvailable: available, walletCredits, service };
    }

    const balanceResult = await db.query(
        `UPDATE users SET
            credits = credits - $1,
            daily_credits_used = COALESCE(daily_credits_used, 0) + $1,
            total_credits_used = COALESCE(total_credits_used, 0) + $1,
            total_actions = COALESCE(total_actions, 0) + 1,
            updated_at = NOW()
         WHERE id = $2 AND credits >= $1
         RETURNING credits`,
        [credits, userId]
    );

    if (!balanceResult.rowCount) {
        return { success: false, error: 'Insufficient credits', creditsAvailable: 0 };
    }
    const transactionResult = await db.query(
        `INSERT INTO credit_transactions (user_id, amount, type, reason, service, metadata, idempotency_key)
         VALUES ($1, $2, $3, $4, $5, $6::jsonb, $7)
         RETURNING id`,
        [userId, credits, isReservation ? 'reservation' : 'debit', reason, service, JSON.stringify({ ...metadata, model }), operationKey]
    );
    const transactionId = transactionResult.rows[0].id;
    let remainingToAllocate = credits;
    const sources: Record<string, any> = {};

    for (const grant of eligibleGrants) {
        if (remainingToAllocate <= 0) break;
        const allocation = Math.min(remainingToAllocate, Number(grant.credits_remaining || 0));
        if (allocation <= 0) continue;
        remainingToAllocate -= allocation;
        sources[grant.source] = (sources[grant.source] || 0) + allocation;
        await db.query(
            `UPDATE credit_grants
             SET credits_remaining = credits_remaining - $1,
                 status = CASE WHEN credits_remaining - $1 <= 0 THEN 'exhausted' ELSE status END,
                 updated_at = NOW()
             WHERE id = $2`,
            [allocation, grant.id]
        );
        await db.query(
            `INSERT INTO credit_consumptions
                (user_id, grant_id, credit_transaction_id, amount, service, reason, model, metadata)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8::jsonb)`,
            [userId, grant.id, transactionId, allocation, service, reason, model, JSON.stringify(metadata || {})]
        );
    }

    if (remainingToAllocate > 0) {
        sources.legacy = (sources.legacy || 0) + remainingToAllocate;
        await db.query(
            `INSERT INTO credit_consumptions
                (user_id, grant_id, credit_transaction_id, amount, service, reason, model, metadata)
             VALUES ($1, NULL, $2, $3, $4, $5, $6, $7::jsonb)`,
            [userId, transactionId, remainingToAllocate, service, reason, model, JSON.stringify({ ...metadata, source: 'legacy_wallet' })]
        );
    }

    await db.query(
        `INSERT INTO usage_logs (user_id, type, model, credits_used, service, credit_transaction_id, metadata)
         VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb)`,
        [userId, service || 'api', model, credits, service, transactionId, JSON.stringify({ ...metadata, reason, sources })]
    );

    return {
        success: true,
        remainingCredits: Number(balanceResult.rows[0].credits),
        creditsCharged: credits,
        service,
        sources,
        transactionId
    };
};

export const getCreditWalletSummary = async (userId: any, db = pool) => {
    await ensureDailyFreeCredits(db, userId);
    const [grantResult, consumptionResult] = await Promise.all([
        db.query(
            `SELECT source, service,
                    COALESCE(SUM(credits_granted), 0)::bigint AS granted,
                    COALESCE(SUM(credits_remaining) FILTER (
                        WHERE status = 'active' AND (expires_at IS NULL OR expires_at > NOW())
                    ), 0)::bigint AS remaining,
                    MIN(expires_at) FILTER (
                        WHERE status = 'active' AND credits_remaining > 0 AND expires_at IS NOT NULL
                    ) AS next_expiration
             FROM credit_grants
             WHERE user_id = $1
             GROUP BY source, service
             ORDER BY source, service NULLS FIRST`,
            [userId]
        ),
        db.query(
            `SELECT COALESCE(g.source, 'legacy') AS source, cc.service,
                    COALESCE(SUM(cc.amount), 0)::bigint AS consumed
             FROM credit_consumptions cc
             LEFT JOIN credit_grants g ON g.id = cc.grant_id
             WHERE cc.user_id = $1
             GROUP BY COALESCE(g.source, 'legacy'), cc.service`,
            [userId]
        )
    ]);

    const bucketUsage = new Map();
    const consumptions: Record<string, any> = {};
    const consumedBySource: Record<string, any> = {};
    for (const row of consumptionResult.rows) {
        const service = normalizeCreditService(row.service);
        const consumed = Number(row.consumed || 0);
        bucketUsage.set(`${row.source}:${service || 'general'}`, consumed);
        consumptions[service || 'general'] = (consumptions[service || 'general'] || 0) + consumed;
        consumedBySource[row.source] = (consumedBySource[row.source] || 0) + consumed;
    }
    const buckets = grantResult.rows.map((row) => ({
        source: row.source,
        service: normalizeCreditService(row.service),
        granted: Number(row.granted || 0),
        remaining: Number(row.remaining || 0),
        used: bucketUsage.get(`${row.source}:${normalizeCreditService(row.service) || 'general'}`) || 0,
        nextExpiration: row.next_expiration || null
    }));
    const totals = buckets.reduce((summary, bucket) => {
        summary.granted += bucket.granted;
        summary.remaining += bucket.remaining;
        summary.bySource[bucket.source] = summary.bySource[bucket.source] || { granted: 0, remaining: 0, used: 0 };
        summary.bySource[bucket.source].granted += bucket.granted;
        summary.bySource[bucket.source].remaining += bucket.remaining;
        return summary;
    }, { granted: 0, remaining: 0, used: 0, bySource: {} as Record<string, any> });
    totals.used = Object.values(consumptions).reduce((sum: number, amount: any) => sum + Number(amount), 0);
    for (const [source, used] of Object.entries(consumedBySource)) {
        totals.bySource[source] = totals.bySource[source] || { granted: 0, remaining: 0, used: 0 };
        totals.bySource[source].used = used;
    }

    return { buckets, consumptions, ...totals };
};

export const commitReservation = async (db: any, transactionId: any) => {
    const result = await db.query(
        `UPDATE credit_transactions SET type = 'debit', updated_at = NOW() WHERE id = $1 AND type = 'reservation' RETURNING id`,
        [transactionId]
    );
    return result.rowCount > 0;
};

export const releaseReservation = async (db: any, transactionId: any) => {
    const txResult = await db.query(`SELECT user_id, amount, type FROM credit_transactions WHERE id = $1 FOR UPDATE`, [transactionId]);
    if (!txResult.rowCount) return false;
    const tx = txResult.rows[0];
    if (tx.type !== 'reservation' && tx.type !== 'debit') return false;
    
    const consumptionsResult = await db.query(`SELECT grant_id, amount FROM credit_consumptions WHERE credit_transaction_id = $1`, [transactionId]);
    
    for (const consumption of consumptionsResult.rows) {
        if (consumption.grant_id) {
            await db.query(
                `UPDATE credit_grants 
                 SET credits_remaining = credits_remaining + $1, 
                     status = CASE WHEN credits_remaining + $1 > 0 THEN 'active' ELSE status END,
                     updated_at = NOW()
                 WHERE id = $2`,
                [consumption.amount, consumption.grant_id]
            );
        }
    }
    
    await db.query(
        `UPDATE users SET
            credits = credits + $1,
            daily_credits_used = GREATEST(0, daily_credits_used - $1),
            total_credits_used = GREATEST(0, total_credits_used - $1),
            updated_at = NOW()
         WHERE id = $2`,
        [tx.amount, tx.user_id]
    );
    
    await db.query(`DELETE FROM credit_consumptions WHERE credit_transaction_id = $1`, [transactionId]);
    await db.query(`DELETE FROM usage_logs WHERE credit_transaction_id = $1`, [transactionId]);
    await db.query(`UPDATE credit_transactions SET type = 'released', updated_at = NOW() WHERE id = $1`, [transactionId]);
    
    return true;
};

export default {
    normalizeCreditService,
    inferCreditService,
    getCreditAvailability,
    hasServiceCredits,
    hasPaygServiceAccess,
    hasPremiumApiAccess,
    grantCreditBucket,
    expireActiveSubscriptionCredits,
    expireElapsedCreditGrants,
    ensureDailyFreeCredits,
    refreshDueSubscriptionCredits,
    consumeCredits,
    commitReservation,
    releaseReservation,
    getCreditWalletSummary,
    PAYG_SOURCE
};
