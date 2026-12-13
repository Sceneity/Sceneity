/**
 * Billing Controller - Razorpay Payments
 * Essential functions for Pricing page
 * Supports: Subscriptions, Credit Packages, PAYG Services
 */

import Razorpay from 'razorpay';
import paypal from '@paypal/checkout-server-sdk';
import crypto from 'crypto';
import pool from '../config/db.js';
import dotenv from 'dotenv';
import invoiceService from '../services/invoiceService.js';
import { PRICING_TIERS, CREDIT_PACKAGES, PAYG_SERVICES, CREDIT_ADDONS, getPaygPackageById, getCreditAddonById, getTierById } from '../config/pricing.js';
import {
    expireActiveSubscriptionCredits,
    ensureDailyFreeCredits,
    getCreditWalletSummary,
    grantCreditBucket,
    normalizeCreditService,
    refreshDueSubscriptionCredits
} from '../services/creditWalletService.js';

dotenv.config();

const DAILY_CREDITS = PRICING_TIERS.FREE?.dailyCredits || 100;
const toCreditNumber = (value: any) => {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : 0;
};

const getPlanCreditAllowance = (tier: any) => {
    if (!tier || tier === 'free') return 0;
    const tierConfig = getTierById(tier) || {};
    return toCreditNumber(tierConfig.monthlyCredits || tierConfig.credits || 0);
};

const getUserCreditBalance = async (userId: any, userOverride: any = null) => {
    const user = userOverride || (await pool.query(
        `SELECT subscription_tier, credits, subscription_started_at, subscription_expires_at, next_credit_reset_at, last_credit_reset
         FROM users WHERE id = $1`,
        [userId]
    )).rows[0];

    if (!user) return null;

    const tier = user.subscription_tier || 'free';
    const walletCredits = toCreditNumber(user.credits);
    const planCredits = getPlanCreditAllowance(tier);
    const weeklyCredits = DAILY_CREDITS;

    const purchasesResult = await pool.query(
        `SELECT COALESCE(SUM(CASE
             WHEN (payment_type <> 'subscription'
               OR metadata->>'type' IN ('credits', 'payg', 'addon', 'custom_credits')
               OR metadata->>'plan' = 'topup'
               OR metadata->>'plan' LIKE 'payg_%'
              ) AND metadata->>'credits' ~ '^[0-9]+(\\.[0-9]+)?$'
             THEN (metadata->>'credits')::numeric
             ELSE 0
         END), 0) AS purchased_credits
         FROM payments
         WHERE user_id = $1 AND status = 'completed'`,
        [userId]
    );

    const usedResult = await pool.query(
        `SELECT COALESCE(SUM(ABS(amount)), 0) AS used_credits
         FROM credit_transactions
         WHERE user_id = $1 AND (type = 'debit' OR amount < 0)`,
        [userId]
    );

    const purchasedCredits = toCreditNumber(purchasesResult.rows[0]?.purchased_credits);
    const purchasedCreditsGranted = purchasedCredits;
    const usedCredits = toCreditNumber(usedResult.rows[0]?.used_credits);
    
    // The user's active wallet balance in DB (user.credits) is the primary source of truth.
    // If not set, calculate remaining balance from allowances and usage.
    const calculatedRemaining = Math.max(0, planCredits + (tier === 'free' ? weeklyCredits : 0) + purchasedCredits - usedCredits);
    const availableCredits = user.credits !== null && user.credits !== undefined ? walletCredits : calculatedRemaining;

    return {
        totalCredits: availableCredits,
        credits: availableCredits,
        walletCredits: availableCredits,
        cumulativeCredits: planCredits + (tier === 'free' ? weeklyCredits : 0) + purchasedCredits,
        planCredits,
        subscriptionCredits: planCredits,
        weeklyCredits: tier === 'free' ? weeklyCredits : 0,
        purchasedCredits,
        purchasedCreditsGranted,
        usedCredits,
        plan: tier,
        nextCreditReset: user.next_credit_reset_at || null,
        lastCreditReset: user.last_credit_reset || null,
        subscription: {
            tier,
            startedAt: user.subscription_started_at || null,
            expiresAt: user.subscription_expires_at || null
        }
    };
};

const logCreditGrant = async (userId: any, amount: any, reason: any) => {
    const credits = toCreditNumber(amount);
    if (credits <= 0) return;

    await pool.query(
        `INSERT INTO credit_transactions (user_id, amount, type, reason)
         VALUES ($1, $2, 'credit', $3)`,
        [userId, credits, reason]
    );
};

const safeCompareSignatures = (expected: any, received: any) => {
    const expectedBuffer = Buffer.from(String(expected || ''), 'utf8');
    const receivedBuffer = Buffer.from(String(received || ''), 'utf8');
    return expectedBuffer.length === receivedBuffer.length
        && crypto.timingSafeEqual(expectedBuffer, receivedBuffer);
};

const getPaymentSource = (metadata: Record<string, any> = {}) => {
    if (metadata.type === 'payg' || String(metadata.plan || '').startsWith('payg_')) return 'payg';
    if (['addon', 'credits', 'custom_credits'].includes(metadata.type) || metadata.plan === 'topup' || String(metadata.plan || '').startsWith('addon_')) return 'addon';
    return 'subscription';
};

const getBillingPeriod = (plan = '', yearly = false) => (
    yearly || String(plan).includes('_yearly') ? 'yearly' : 'monthly'
);

const addPeriod = (period: any) => {
    const date = new Date();
    if (period === 'yearly') date.setUTCFullYear(date.getUTCFullYear() + 1);
    else date.setUTCMonth(date.getUTCMonth() + 1);
    return date;
};

const fulfillCompletedPayment = async (db: any, payment: any, { providerSubscriptionId = null }: Record<string, any> = {}) => {
    const metadata = payment.metadata || {};
    const source = getPaymentSource(metadata);
    const credits = Math.max(0, Number(metadata.credits || 0));

    if (source !== 'subscription') {
        const service = source === 'payg' ? normalizeCreditService(metadata.service || metadata.plan) : null;
        return grantCreditBucket(db, {
            userId: payment.user_id,
            amount: credits,
            source,
            service,
            paymentId: payment.id,
            idempotencyKey: `payment:${payment.id}`,
            reason: `credit_purchase:${metadata.plan || metadata.type || source}`,
            metadata: {
                ...metadata,
                accessTier: service === 'chat_premium' ? 'pro' : undefined,
                provider: payment.provider
            }
        });
    }

    const rawPlan = String(metadata.plan || 'free');
    const basePlanId = rawPlan.replace('_yearly', '');
    const tierConfig = getTierById(basePlanId);
    if (!tierConfig || basePlanId === 'free' || tierConfig.internal) {
        throw new Error('Invalid subscription plan metadata');
    }
    const billingPeriod = getBillingPeriod(rawPlan, metadata.yearly);
    const periodEnd = addPeriod(billingPeriod);
    const creditPeriodEnd = addPeriod('monthly');
    const planCredits = Number(tierConfig.monthlyCredits || tierConfig.credits || 0);
    const providerId = providerSubscriptionId || payment.provider_subscription_id || payment.provider_order_id;

    let subscriptionResult;
    if (payment.provider === 'paypal') {
        subscriptionResult = await db.query(
            `INSERT INTO subscriptions
                (user_id, provider, paypal_subscription_id, plan, billing_period, plan_credits, status,
                 start_date, next_billing_date, current_period_start, current_period_end, provider_plan_id)
             VALUES ($1, 'paypal', $2, $3, $4, $5, 'active', NOW(), $6, NOW(), $6, $7)
             ON CONFLICT (paypal_subscription_id) WHERE paypal_subscription_id IS NOT NULL
             DO UPDATE SET status = 'active', plan = EXCLUDED.plan, billing_period = EXCLUDED.billing_period,
                           plan_credits = EXCLUDED.plan_credits, next_billing_date = EXCLUDED.next_billing_date,
                           current_period_start = NOW(), current_period_end = EXCLUDED.current_period_end,
                           provider_plan_id = EXCLUDED.provider_plan_id, updated_at = NOW()
             RETURNING id`,
            [payment.user_id, providerId, rawPlan, billingPeriod, planCredits, periodEnd, metadata.providerPlanId || null]
        );
    } else {
        subscriptionResult = await db.query(
            `INSERT INTO subscriptions
                (user_id, provider, razorpay_subscription_id, plan, billing_period, plan_credits, status,
                 start_date, next_billing_date, current_period_start, current_period_end, provider_plan_id)
             VALUES ($1, 'razorpay', $2, $3, $4, $5, 'active', NOW(), $6, NOW(), $6, $7)
             ON CONFLICT (razorpay_subscription_id) WHERE razorpay_subscription_id IS NOT NULL
             DO UPDATE SET status = 'active', plan = EXCLUDED.plan, billing_period = EXCLUDED.billing_period,
                           plan_credits = EXCLUDED.plan_credits, next_billing_date = EXCLUDED.next_billing_date,
                           current_period_start = NOW(), current_period_end = EXCLUDED.current_period_end,
                           provider_plan_id = EXCLUDED.provider_plan_id, updated_at = NOW()
             RETURNING id`,
            [payment.user_id, providerId, rawPlan, billingPeriod, planCredits, periodEnd, metadata.providerPlanId || null]
        );
    }

    const subscriptionId = subscriptionResult.rows[0].id;
    
    // Auto-cancel previous active subscriptions for upgrades/downgrades
    const oldSubs = await db.query(
        `SELECT * FROM subscriptions
         WHERE user_id = $1 AND status IN ('active', 'authenticated', 'pending') AND id != $2`,
        [payment.user_id, subscriptionId]
    );
    for (const sub of oldSubs.rows) {
        try {
            await cancelSubscriptionHelper(sub, db);
        } catch (err) {
            console.error('Failed to auto-cancel old subscription:', err);
        }
    }

    await expireActiveSubscriptionCredits(db, payment.user_id);
    const grant = await grantCreditBucket(db, {
        userId: payment.user_id,
        amount: planCredits,
        source: 'subscription',
        paymentId: payment.id,
        subscriptionId,
        expiresAt: creditPeriodEnd,
        idempotencyKey: `subscription:${providerId}:initial`,
        reason: `subscription:${basePlanId}`,
        metadata: { ...metadata, billingPeriod, provider: payment.provider }
    });
    await db.query(
        `UPDATE users SET
            subscription_tier = $1,
            subscription_started_at = COALESCE(subscription_started_at, NOW()),
            subscription_expires_at = $2,
            subscription_provider = $3,
            next_credit_reset_at = $4,
            updated_at = NOW()
         WHERE id = $5`,
        [basePlanId, periodEnd, payment.provider, creditPeriodEnd, payment.user_id]
    );
    
    // Generate Invoice
    try {
        const metadata = payment.metadata || {};
        const customerId = payment.customer_id;
        if (customerId) {
            const customerResult = await db.query('SELECT * FROM customers WHERE id = $1', [customerId]);
            const addressResult = await db.query('SELECT * FROM billing_addresses WHERE customer_id = $1', [customerId]);
            
            let billingName = 'Valued Customer';
            let billingAddress = null;
            if (addressResult.rowCount > 0) {
                billingName = addressResult.rows[0].full_name;
                billingAddress = addressResult.rows[0];
            } else if (customerResult.rowCount > 0) {
                billingName = customerResult.rows[0].name || customerResult.rows[0].email;
            }

            const invoice = await invoiceService.createInvoice({
                userId: payment.user_id,
                paymentId: payment.id,
                subscriptionId: subscriptionId,
                subtotal: Number(payment.amount || 0) / 100,
                discount: Number(payment.discount_amount || 0) / 100,
                tax: Number(payment.tax_amount || 0) / 100,
                total: Number(payment.total_amount || payment.amount || 0) / 100,
                currency: payment.currency || 'USD',
                billingName,
                billingAddress,
                planName: tierConfig.name
            });

            if (invoice.success) {
                await db.query('UPDATE payments SET invoice_url = $1 WHERE id = $2', [invoice.pdfPath, payment.id]);
            }
        }
    } catch (e) {
        console.error('Error generating invoice during fulfillment:', e);
    }

    return { ...grant, subscriptionId, periodEnd, plan: basePlanId };
};

const serializePayment = (row: any) => ({
    id: row.id,
    provider: row.provider,
    providerPaymentId: row.provider_payment_id || null,
    amount: Number(row.amount || 0),
    currency: row.currency || 'USD',
    type: row.payment_type,
    status: row.status,
    description: row.metadata?.plan || row.metadata?.type || row.payment_type,
    credits: Number(row.metadata?.credits || 0),
    metadata: row.metadata || {},
    invoiceUrl: row.invoice_url || null,
    paidAt: row.paid_at || null,
    createdAt: row.created_at
});

const refreshUserSubscriptionCredits = async (userId: any) => {
    const client = await pool.connect();
    try {
        await client.query('BEGIN');
        await ensureDailyFreeCredits(client, userId, DAILY_CREDITS);
        const result = await refreshDueSubscriptionCredits(client, userId);
            await client.query('COMMIT');
        return result;
    } catch (error) {
        await client.query('ROLLBACK').catch(() => {});
        throw error;
    } finally {
        client.release();
    }
};

// PayPal instance (lazy init)
let paypalClient: any = null;

function getPaypalClient() {
    if (paypalClient) return paypalClient;

    const clientId = process.env.PAYPAL_CLIENT_ID;
    const clientSecret = process.env.PAYPAL_CLIENT_SECRET;
    const mode = process.env.PAYPAL_MODE || 'sandbox';

    if (!clientId || !clientSecret) {
        console.warn('PayPal credentials not configured');
        return null;
    }

    const environment = mode === 'live'
        ? new paypal.core.LiveEnvironment(clientId, clientSecret)
        : new paypal.core.SandboxEnvironment(clientId, clientSecret);

    paypalClient = new paypal.core.PayPalHttpClient(environment);
    return paypalClient;
}

// Razorpay instance (lazy init)
let razorpay: any = null;

function getRazorpay() {
    if (razorpay) return razorpay;

    const keyId = process.env.RAZORPAY_KEY_ID;
    const keySecret = process.env.RAZORPAY_KEY_SECRET;

    if (!keyId || !keySecret) {
        console.warn('Razorpay keys not configured');
        return null;
    }

    razorpay = new Razorpay({
        key_id: keyId,
        key_secret: keySecret
    });

    return razorpay;
}

async function getOrCreateRazorpayPlan(rzpInstance: any, tier: any, yearly: any, amountPaise: any) {
    const billingPeriod = yearly ? 'yearly' : 'monthly';
    const planKey = `razorpay:${tier.id}:${billingPeriod}:INR`;
    const existing = await pool.query(
        `SELECT provider_plan_id FROM billing_plans WHERE plan_key = $1 AND provider = 'razorpay'`,
        [planKey]
    );
    if (existing.rowCount) return existing.rows[0].provider_plan_id;

    const plan = await rzpInstance.plans.create({
        period: yearly ? 'yearly' : 'monthly',
        interval: 1,
        item: {
            name: `Sceneity ${tier.name} ${yearly ? 'Yearly' : 'Monthly'}`,
            amount: amountPaise,
            currency: 'INR',
            description: tier.description || `${tier.name} AI subscription`
        },
        notes: { tier: tier.id, billingPeriod }
    });
    await pool.query(
        `INSERT INTO billing_plans (plan_key, provider, provider_plan_id)
         VALUES ($1, 'razorpay', $2)
         ON CONFLICT (plan_key) DO UPDATE SET provider_plan_id = EXCLUDED.provider_plan_id`,
        [planKey, plan.id]
    );
    return plan.id;
}

/**
 * Get pricing data
 */
export const getPricing = async (req: any, res: any) => {
    try {
        const publicTiers = Object.fromEntries(
            Object.entries(PRICING_TIERS).filter(([_, t]: [string, any]) => !t.internal)
        );
        res.json({
            tiers: publicTiers,
            packages: CREDIT_PACKAGES,
            paygServices: PAYG_SERVICES,
            creditAddons: CREDIT_ADDONS,
            currencies: ['USD', 'INR'],
            gateways: { USD: 'paypal', INR: 'razorpay' }
        });
    } catch (err) {
        console.error('Get pricing error:', err);
        res.status(500).json({ error: 'Server error' });
    }
};

/**
 * Get user billing info with tier limits and usage stats
 */
export const getBillingInfo = async (req: any, res: any) => {
    try {
        const userId = req.user.id;
        await refreshUserSubscriptionCredits(userId);
        const result = await pool.query(
            `SELECT name, email, subscription_tier, credits, 
             daily_credits_used, daily_images_used, daily_messages_used,
             monthly_images_used, last_credit_reset, next_credit_reset_at,
             subscription_started_at, subscription_expires_at, subscription_provider
             FROM users WHERE id = $1`,
            [userId]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'User not found' });
        }

        const user = result.rows[0];
        const tier = user.subscription_tier || 'free';
        const tierConfig = getTierById(tier);

        // Check if daily reset needed (for free users)
        const now = new Date();
        const lastReset = user.last_credit_reset ? new Date(user.last_credit_reset) : null;
        const needsReset = !lastReset || lastReset.toDateString() !== now.toDateString();

        let dailyCreditsUsed = user.daily_credits_used || 0;
        let dailyImagesUsed = user.daily_images_used || 0;
        let dailyMessagesUsed = user.daily_messages_used || 0;

        // Reset daily counters if needed
        if (needsReset) {
            await pool.query(
                `UPDATE users SET 
                 daily_credits_used = 0, 
                 daily_images_used = 0, 
                 daily_messages_used = 0,
                 last_credit_reset = NOW()
                 WHERE id = $1`,
                [userId]
            );
            dailyCreditsUsed = 0;
            dailyImagesUsed = 0;
            dailyMessagesUsed = 0;
        }

        const creditBalance = await getUserCreditBalance(userId, user);
        if (!creditBalance) {
            return res.status(404).json({ error: 'User not found' });
        }
        const [walletSummary, subscriptionResult, paymentResult] = await Promise.all([
            getCreditWalletSummary(userId),
            pool.query(
                `SELECT id, provider, paypal_subscription_id, razorpay_subscription_id, plan, billing_period,
                        plan_credits, status, start_date, next_billing_date, cancel_at,
                        cancel_at_period_end, current_period_start, current_period_end, provider_plan_id
                 FROM subscriptions
                 WHERE user_id = $1
                 ORDER BY CASE WHEN status IN ('active', 'authenticated') THEN 0 ELSE 1 END, created_at DESC
                 LIMIT 1`,
                [userId]
            ),
            pool.query(
                `SELECT id, provider, provider_payment_id, amount, currency, payment_type, status,
                        metadata, invoice_url, paid_at, created_at
                 FROM payments
                 WHERE user_id = $1
                 ORDER BY created_at DESC
                 LIMIT 20`,
                [userId]
            )
        ]);
        const subscription = subscriptionResult.rows[0] || null;
        const premiumBucket = walletSummary.buckets.find((bucket) => bucket.service === 'chat_premium' && bucket.remaining > 0);

        res.json({
            success: true,
            billing: {
                name: user.name,
                email: user.email,
                tier: tier,
                credits: creditBalance.totalCredits,
                totalCredits: creditBalance.totalCredits,
                walletCredits: creditBalance.walletCredits,
                planCredits: creditBalance.planCredits,
                subscriptionCredits: creditBalance.subscriptionCredits,
                weeklyCredits: creditBalance.weeklyCredits,
                purchasedCredits: creditBalance.purchasedCredits,
                purchasedCreditsGranted: creditBalance.purchasedCreditsGranted,
                creditBalance,
                creditWallet: walletSummary,
                premiumApiAccess: {
                    enabled: Boolean(premiumBucket) || ['pro', 'power', 'admin'].includes(tier),
                    source: premiumBucket ? 'payg' : (tier === 'free' ? null : 'subscription'),
                    remainingCredits: premiumBucket?.remaining || 0,
                    accessTier: premiumBucket ? 'pro' : tier
                },
                subscription: subscription ? {
                    id: subscription.id,
                    provider: subscription.provider,
                    providerSubscriptionId: subscription.paypal_subscription_id || subscription.razorpay_subscription_id,
                    plan: subscription.plan,
                    billingPeriod: subscription.billing_period,
                    planCredits: Number(subscription.plan_credits || 0),
                    status: subscription.status,
                    startedAt: subscription.start_date,
                    nextBillingDate: subscription.next_billing_date,
                    currentPeriodStart: subscription.current_period_start,
                    currentPeriodEnd: subscription.current_period_end,
                    cancelAt: subscription.cancel_at,
                    cancelAtPeriodEnd: Boolean(subscription.cancel_at_period_end)
                } : null,
                payments: paymentResult.rows.map(serializePayment),
                paymentProviders: [...new Set(paymentResult.rows.filter((row) => row.status === 'completed').map((row) => row.provider).filter(Boolean))],
                limits: {
                    dailyCredits: tierConfig.dailyCredits || tierConfig.monthlyCredits || 0,
                    monthlyCredits: tierConfig.monthlyCredits || tierConfig.credits || 0,
                    ...tierConfig.limits
                },
                usage: {
                    dailyCreditsUsed,
                    dailyImagesUsed,
                    dailyMessagesUsed,
                    monthlyImagesUsed: user.monthly_images_used || 0,
                    usedCredits: creditBalance.usedCredits
                }
            }
        });
    } catch (err) {
        console.error('Get billing info error:', err);
        res.status(500).json({ error: 'Server error' });
    }
};

export const getBillingHistory = async (req: any, res: any) => {
    try {
        const userId = req.user.id;
        const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
        const limit = Math.min(100, Math.max(1, Number.parseInt(req.query.limit, 10) || 20));
        const offset = (page - 1) * limit;
        const [payments, count] = await Promise.all([
            pool.query(
                `SELECT id, provider, provider_payment_id, amount, currency, payment_type, status,
                        metadata, invoice_url, paid_at, created_at
                 FROM payments
                 WHERE user_id = $1
                 ORDER BY created_at DESC
                 LIMIT $2 OFFSET $3`,
                [userId, limit, offset]
            ),
            pool.query('SELECT COUNT(*)::int AS total FROM payments WHERE user_id = $1', [userId])
        ]);
        const total = Number(count.rows[0]?.total || 0);
        res.set('Cache-Control', 'no-store');
        res.json({
            success: true,
            payments: payments.rows.map(serializePayment),
            pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) }
        });
    } catch (err) {
        console.error('Get billing history error:', err);
        res.status(500).json({ success: false, error: 'Failed to fetch billing history' });
    }
};

/**
 * Get user credits
 */
export const getCredits = async (req: any, res: any) => {
    try {
        const userId = req.user.id;
        await refreshUserSubscriptionCredits(userId);
        const result = await pool.query('SELECT credits, last_credit_reset, next_credit_reset_at, subscription_tier, subscription_started_at, subscription_expires_at FROM users WHERE id = $1', [userId]);

        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'User not found' });
        }

        const user = result.rows[0];
        const credits = user.credits || 0;
        const tier = user.subscription_tier || 'free';

        const creditBalance = await getUserCreditBalance(userId, { ...user, credits });
        if (!creditBalance) {
            return res.status(404).json({ error: 'User not found' });
        }

        // Calculate currently reserved (in-flight) credits
        let reservedCredits = 0;
        try {
            const reservedResult = await pool.query(
                `SELECT COALESCE(SUM(ABS(amount)), 0) as reserved FROM credit_transactions WHERE user_id = $1 AND type = 'reservation'`,
                [userId]
            );
            reservedCredits = Number(reservedResult.rows[0]?.reserved) || 0;
        } catch (reservedErr: any) {
            console.warn('[getCredits] Reserved credits query warning:', reservedErr.message);
        }

        res.json({
            success: true,
            credits: creditBalance.totalCredits,
            totalCredits: creditBalance.totalCredits,
            walletCredits: creditBalance.walletCredits,
            planCredits: creditBalance.planCredits,
            subscriptionCredits: creditBalance.subscriptionCredits,
            weeklyCredits: creditBalance.weeklyCredits,
            purchasedCredits: creditBalance.purchasedCredits,
            purchasedCreditsGranted: creditBalance.purchasedCreditsGranted,
            usedCredits: creditBalance.usedCredits,
            reservedCredits,
            availableCredits: Math.max(0, creditBalance.totalCredits - reservedCredits),
            plan: tier,
            nextCreditReset: creditBalance.nextCreditReset,
            creditBalance: { ...creditBalance, reserved: reservedCredits }
        });
    } catch (err) {
        console.error('Error getting credits:', err);
        res.status(500).json({ error: 'Internal server error' });
    }
};

const calculateTax = (_amount?: any, _address?: any) => 0;

const validateCoupon = async (code: any, amount: any, currency: any) => {
    if (!code) return { discount: 0, valid: true };
    const res = await pool.query(
        `SELECT * FROM coupons WHERE code = $1 AND active = true AND (expires_at IS NULL OR expires_at > NOW())`,
        [code.toUpperCase()]
    );
    if (!res.rowCount) return { discount: 0, valid: false, error: 'Invalid or expired coupon' };
    
    const coupon = res.rows[0];
    if (coupon.max_redemptions && coupon.redeemed_count >= coupon.max_redemptions) {
        return { discount: 0, valid: false, error: 'Coupon usage limit reached' };
    }
    
    let discount = 0;
    if (coupon.discount_type === 'percentage') {
        discount = amount * (Number(coupon.discount_value) / 100);
    } else {
        discount = Number(coupon.discount_value);
    }
    
    return { discount: Math.min(discount, amount), valid: true, coupon };
};

/**
 * Create Razorpay order
 * Supports: subscription, credits, payg (service-specific)
 * Supports international payments in USD
 */
export const createCheckoutSession = async (req: any, res: any) => {
    try {
        const { type, id, yearly, currency: requestedCurrency, billingAddress, couponCode } = req.body;
        const userId = req.user.id;

        const USD_TO_INR = 90;
        const currency = (requestedCurrency === 'USD') ? 'USD' : 'INR';
        const isInternational = currency === 'USD';

        if (isInternational) {
            const paypalInstance = getPaypalClient();
            if (!paypalInstance) {
                return res.status(503).json({ error: 'PayPal not configured for international payments' });
            }
        } else {
            const rzpInstance = getRazorpay();
            if (!rzpInstance) {
                return res.status(503).json({ error: 'Razorpay not configured for INR payments' });
            }
        }

        let amountUSD = 0;
        let creditsToAdd = 0;
        let planId = null;
        let serviceType = null;
        let subscriptionTier: any = null;

        if (type === 'subscription') {
            const tier: any = Object.values(PRICING_TIERS).find(t => t.id === id);
            if (!tier) return res.status(400).json({ error: 'Invalid plan' });
            amountUSD = yearly ? tier.priceYearly : tier.price;
            planId = yearly ? `${tier.id}_yearly` : tier.id;
            creditsToAdd = Number(tier.monthlyCredits || tier.credits || 0);
            subscriptionTier = tier;
        } else if (type === 'credits') {
            const pkg: any = CREDIT_PACKAGES.find(p => p.id === id);
            if (!pkg) return res.status(400).json({ error: 'Invalid package' });
            amountUSD = pkg.price;
            creditsToAdd = pkg.amount + (pkg.bonus || 0);
            planId = 'topup';
        } else if (type === 'payg') {
            const paygResult: any = getPaygPackageById(id);
            if (!paygResult) return res.status(400).json({ error: 'Invalid PAYG package' });
            const { service, ...pkg } = paygResult;
            amountUSD = pkg.price;
            creditsToAdd = (pkg.amount * service.baseCredits) + (pkg.bonus || 0);
            planId = `payg_${service.id}`;
            serviceType = service.id;
        } else if (type === 'addon') {
            const addon = getCreditAddonById(id);
            if (!addon || addon.custom) return res.status(400).json({ error: 'Invalid or custom add-on' });
            amountUSD = addon.price;
            creditsToAdd = addon.credits;
            planId = `addon_${addon.id}`;
        } else if (type === 'custom_credits') {
            const { amount } = req.body;
            if (!amount || amount < 1000) return res.status(400).json({ error: 'Minimum 1,000 credits required' });
            creditsToAdd = parseInt(amount);
            let rate = 0.005;
            if (creditsToAdd >= 500000) rate = 0.0010;
            else if (creditsToAdd >= 250000) rate = 0.0015;
            else if (creditsToAdd >= 100000) rate = 0.0020;
            else if (creditsToAdd >= 50000) rate = 0.0025;
            else if (creditsToAdd >= 25000) rate = 0.0030;
            else if (creditsToAdd >= 10000) rate = 0.0040;
            else if (creditsToAdd >= 5000) rate = 0.0040;
            else if (creditsToAdd >= 3000) rate = 0.0040;
            else if (creditsToAdd >= 2000) rate = 0.0045;
            amountUSD = creditsToAdd * rate;
            planId = `addon_custom_${creditsToAdd}`;
        } else {
            return res.status(400).json({ error: 'Invalid type' });
        }

        if (amountUSD === 0) return res.status(400).json({ error: 'Invalid amount' });

        const couponResult = await validateCoupon(couponCode, amountUSD, 'USD');
        if (!couponResult.valid && couponCode) {
            return res.status(400).json({ error: couponResult.error });
        }
        const subtotalUSD = amountUSD;
        const discountUSD = couponResult.discount;
        let taxableAmountUSD = subtotalUSD - discountUSD;
        if (taxableAmountUSD < 0) taxableAmountUSD = 0;
        
        const taxUSD = calculateTax(taxableAmountUSD, billingAddress);
        const finalTotalUSD = taxableAmountUSD + taxUSD;

        let amount, taxAmount, discountAmount, subtotalAmount;
        if (isInternational) {
            amount = Math.round(finalTotalUSD * 100);
            taxAmount = Math.round(taxUSD * 100);
            discountAmount = Math.round(discountUSD * 100);
            subtotalAmount = Math.round(subtotalUSD * 100);
        } else {
            amount = Math.round(finalTotalUSD * USD_TO_INR * 100);
            taxAmount = Math.round(taxUSD * USD_TO_INR * 100);
            discountAmount = Math.round(discountUSD * USD_TO_INR * 100);
            subtotalAmount = Math.round(subtotalUSD * USD_TO_INR * 100);
        }

        let customerId = null;
        if (billingAddress && billingAddress.country) {
            let custRes = await pool.query('SELECT id FROM customers WHERE user_id = $1 AND gateway = $2', [userId, isInternational ? 'paypal' : 'razorpay']);
            if (custRes.rowCount === 0) {
                 custRes = await pool.query(
                     `INSERT INTO customers (user_id, gateway, gateway_customer_id, email, name) VALUES ($1, $2, $3, $4, $5) RETURNING id`,
                     [userId, isInternational ? 'paypal' : 'razorpay', 'pending', req.user.email, billingAddress.name || '']
                 );
            }
            customerId = custRes.rows[0].id;
            
            await pool.query(
                `INSERT INTO billing_addresses (user_id, customer_id, full_name, address, city, state, postal_code, country, tax_id) 
                 VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
                 ON CONFLICT (user_id) DO UPDATE SET full_name=EXCLUDED.full_name, address=EXCLUDED.address, city=EXCLUDED.city, state=EXCLUDED.state, postal_code=EXCLUDED.postal_code, country=EXCLUDED.country, tax_id=EXCLUDED.tax_id`,
                [userId, customerId, billingAddress.name, billingAddress.address, billingAddress.city, billingAddress.state, billingAddress.postal_code, billingAddress.country, billingAddress.tax_id || null]
            );
        }

        const metadata = {
            plan: planId,
            credits: creditsToAdd,
            yearly: yearly,
            type: type,
            coupon: couponCode || null,
            subtotal: subtotalAmount,
            discount: discountAmount,
            tax: taxAmount,
            total: amount,
            ...(serviceType && { service: serviceType })
        };

        const dbPaymentType = type === 'payg' ? 'credits' : type;

        if (isInternational) {
            const paypalInstance = getPaypalClient();
            const request = new paypal.orders.OrdersCreateRequest();
            request.prefer("return=representation");
            request.requestBody({
                intent: 'CAPTURE',
                purchase_units: [{
                    reference_id: `rcpt_${userId.slice(0, 8)}_${Date.now()}`,
                    amount: {
                        currency_code: 'USD',
                        value: Number(finalTotalUSD).toFixed(2)
                    },
                    description: `Sceneity ${type} - ${planId}`
                }],
                application_context: {
                    brand_name: 'Sceneity AI',
                    landing_page: 'NO_PREFERENCE',
                    user_action: 'PAY_NOW'
                }
            });

            const order = await paypalInstance.execute(request);
            const orderID = order.result.id;

            await pool.query(
                `INSERT INTO payments (user_id, provider, provider_order_id, amount, tax_amount, discount_amount, total_amount, currency, payment_type, metadata, status, customer_id)
                 VALUES ($1, 'paypal', $2, $3, $4, $5, $6, 'USD', $7, $8, 'pending', $9)`,
                [userId, orderID, subtotalAmount, taxAmount, discountAmount, amount, dbPaymentType, JSON.stringify(metadata), customerId]
            );

            return res.json({
                success: true,
                provider: 'paypal',
                orderId: orderID,
                id: orderID,
                amount,
                currency: 'USD',
                clientId: process.env.PAYPAL_CLIENT_ID
            });
        } else {
            const rzpInstance = getRazorpay();
            if (type === 'subscription') {
                const providerPlanId = await getOrCreateRazorpayPlan(rzpInstance, subscriptionTier, Boolean(yearly), amount);
                const providerSubscription = await rzpInstance.subscriptions.create({
                    plan_id: providerPlanId,
                    total_count: yearly ? 10 : 120,
                    quantity: 1,
                    customer_notify: 1,
                    notes: {
                        userId: String(userId),
                        tier: subscriptionTier?.id || planId,
                        billingPeriod: yearly ? 'yearly' : 'monthly'
                    }
                });
                const subscriptionRecord = await pool.query(
                    `INSERT INTO subscriptions
                        (user_id, provider, razorpay_subscription_id, plan, billing_period, plan_credits,
                         status, provider_plan_id, current_period_start, current_period_end, customer_id)
                     VALUES ($1, 'razorpay', $2, $3, $4, $5, 'pending', $6, NOW(), NOW() + INTERVAL '1 day' * $7, $8)
                     RETURNING id`,
                    [userId, providerSubscription.id, planId, yearly ? 'yearly' : 'monthly', creditsToAdd, providerPlanId, yearly ? 365 : 30, customerId]
                );
                await pool.query(
                    `INSERT INTO payments
                        (user_id, provider, provider_order_id, provider_subscription_id, amount, tax_amount, discount_amount, total_amount, currency,
                         payment_type, metadata, status, auto_renew, idempotency_key, customer_id)
                     VALUES ($1, 'razorpay', $2, $2, $3, $4, $5, $6, 'INR', 'subscription', $7::jsonb, 'pending', TRUE, $8, $9)`,
                    [userId, providerSubscription.id, subtotalAmount, taxAmount, discountAmount, amount, JSON.stringify({ ...metadata, providerPlanId, subscriptionRecordId: subscriptionRecord.rows[0].id }), `razorpay:subscription:${providerSubscription.id}`, customerId]
                );
                return res.json({
                    success: true,
                    provider: 'razorpay',
                    checkoutType: 'subscription',
                    subscriptionId: providerSubscription.id,
                    amount,
                    currency: 'INR',
                    keyId: process.env.RAZORPAY_KEY_ID
                });
            }

            const options = {
                amount: amount,
                currency: currency,
                receipt: `rcpt_${userId.slice(0, 8)}_${Date.now()}`,
                notes: {
                    userId: String(userId),
                    plan: planId,
                    type: type,
                    credits: String(creditsToAdd),
                    yearly: yearly ? 'true' : 'false',
                    originalCurrency: currency,
                    amountUSD: String(amountUSD)
                }
            };

            const order = await rzpInstance.orders.create(options);

            await pool.query(
                `INSERT INTO payments (user_id, razorpay_order_id, provider, provider_order_id, amount, tax_amount, discount_amount, total_amount, currency, payment_type, metadata, status, customer_id)
                 VALUES ($1, $2, 'razorpay', $2, $3, $4, $5, $6, $7, $8, $9, 'pending', $10)`,
                [userId, order.id, subtotalAmount, taxAmount, discountAmount, amount, currency, dbPaymentType, JSON.stringify(metadata), customerId]
            );

            return res.json({
                success: true,
                provider: 'razorpay',
                orderId: order.id,
                amount: amount,
                currency: currency,
                keyId: process.env.RAZORPAY_KEY_ID
            });
        }
    } catch (err: any) {
        console.error('Create order error:', err);
        res.status(500).json({ error: (err.error && err.error.description) || err.message || 'Server error' });
    }
};

export const verifyPayment = async (req: any, res: any) => {
    try {
        const { razorpay_order_id, razorpay_subscription_id, razorpay_payment_id, razorpay_signature } = req.body;
        const userId = req.user.id;
        const providerReference = razorpay_subscription_id || razorpay_order_id;

        if (!providerReference || !razorpay_payment_id || !razorpay_signature) {
            return res.status(400).json({ error: 'Missing payment details' });
        }

        const pendingPayment = await pool.query(
            `SELECT * FROM payments
             WHERE user_id = $1 AND provider = 'razorpay'
               AND (provider_order_id = $2 OR razorpay_order_id = $2)
             ORDER BY created_at DESC LIMIT 1`,
            [userId, providerReference]
        );
        if (!pendingPayment.rowCount) {
            return res.status(404).json({ error: 'Payment order not found' });
        }
        if (pendingPayment.rows[0].status === 'completed') {
            return res.json({ success: true, alreadyProcessed: true });
        }

        const storedReference = pendingPayment.rows[0].provider_order_id || pendingPayment.rows[0].razorpay_order_id;
        const signatureBody = razorpay_subscription_id
            ? `${razorpay_payment_id}|${storedReference}`
            : `${storedReference}|${razorpay_payment_id}`;
        const expectedSignature = crypto
            .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET || '')
            .update(signatureBody)
            .digest('hex');

        if (!safeCompareSignatures(expectedSignature, razorpay_signature)) {
            await pool.query(
                `UPDATE payments SET status='failed', updated_at=NOW() WHERE id=$1 AND status='pending'`,
                [pendingPayment.rows[0].id]
            );
            return res.status(400).json({ error: 'Invalid signature' });
        }

        const client = await pool.connect();
        try {
            await client.query('BEGIN');

            const paymentResult = await client.query(
                `UPDATE payments
                 SET status='completed',
                     provider_payment_id=$1::text,
                     paid_at=NOW(),
                     updated_at=NOW(),
                     metadata = metadata || jsonb_build_object('razorpay_payment_id', $1::text, 'razorpay_signature', $2::text)
                 WHERE id=$3 AND user_id=$4 AND status='pending'
                 RETURNING *`,
                [razorpay_payment_id, razorpay_signature, pendingPayment.rows[0].id, userId]
            );

            if (!paymentResult.rowCount) {
                await client.query('ROLLBACK');
                return res.json({ success: true, alreadyProcessed: true });
            }

            const fulfillment = await fulfillCompletedPayment(client, paymentResult.rows[0], {
                providerSubscriptionId: razorpay_subscription_id || null
            });

            await client.query('COMMIT');
            res.json({ success: true, fulfillment, remainingCredits: fulfillment?.grant?.credits_remaining ?? null });
        } catch (error) {
            await client.query('ROLLBACK').catch(() => {});
            throw error;
        } finally {
            client.release();
        }

    } catch (err) {
        console.error('Verify payment error:', err);
        res.status(500).json({ error: 'Server error' });
    }
};

/**
 * PayPal Order Creation (helper endpoint)
 */
export const createPaypalOrder = async (req: any, res: any) => {
    req.body.currency = 'USD';
    return createCheckoutSession(req, res);
};

/**
 * Capture PayPal order
 */
export const capturePaypalOrder = async (req: any, res: any) => {
    try {
        const { orderID, orderId } = req.body;
        const targetOrderId = orderID || orderId;
        const userId = req.user.id;

        if (!targetOrderId) {
            return res.status(400).json({ error: 'Missing PayPal order ID' });
        }

        const paypalInstance = getPaypalClient();
        if (!paypalInstance) {
            return res.status(503).json({ error: 'PayPal not configured' });
        }

        const request = new paypal.orders.OrdersCaptureRequest(targetOrderId);
        request.requestBody({});
        const capture = await paypalInstance.execute(request);

        if (capture.result.status !== 'COMPLETED') {
            return res.status(400).json({ error: 'PayPal payment not completed' });
        }

        const captureId = capture.result.purchase_units?.[0]?.payments?.captures?.[0]?.id || targetOrderId;

        const client = await pool.connect();
        try {
            await client.query('BEGIN');

            const paymentResult = await client.query(
                `UPDATE payments
                 SET status='completed',
                     provider_payment_id=$1::text,
                     paid_at=NOW(),
                     updated_at=NOW(),
                     metadata = metadata || jsonb_build_object('paypal_capture_id', $1::text, 'paypal_order_id', $2::text)
                 WHERE provider_order_id=$2::text AND user_id=$3 AND status='pending'
                 RETURNING *`,
                [captureId, targetOrderId, userId]
            );

            if (!paymentResult.rowCount) {
                await client.query('ROLLBACK');
                return res.json({ success: true, alreadyProcessed: true });
            }

            const fulfillment = await fulfillCompletedPayment(client, paymentResult.rows[0]);

            await client.query('COMMIT');
            res.json({ success: true, captureId, fulfillment });
        } catch (error) {
            await client.query('ROLLBACK').catch(() => {});
            throw error;
        } finally {
            client.release();
        }

    } catch (err: any) {
        console.error('Capture PayPal error:', err);
        res.status(500).json({ error: err.message || 'Server error capturing PayPal order' });
    }
};

/**
 * Helper to get PayPal REST access token
 */
async function getPaypalAccessToken() {
    const clientId = process.env.PAYPAL_CLIENT_ID;
    const clientSecret = process.env.PAYPAL_CLIENT_SECRET;
    const mode = process.env.PAYPAL_MODE || 'sandbox';
    const baseUrl = mode === 'live' ? 'https://api-m.paypal.com' : 'https://api-m.sandbox.paypal.com';

    if (!clientId || !clientSecret) {
        return null;
    }

    const auth = Buffer.from(`${clientId}:${clientSecret}`).toString('base64');
    try {
        const response = await fetch(`${baseUrl}/v1/oauth2/token`, {
            method: 'POST',
            headers: {
                'Authorization': `Basic ${auth}`,
                'Content-Type': 'application/x-www-form-urlencoded'
            },
            body: 'grant_type=client_credentials'
        });
        const data: any = await response.json();
        return { accessToken: data.access_token, baseUrl };
    } catch (err) {
        console.error('PayPal OAuth Token error:', err);
        return null;
    }
}

/**
 * Create or retrieve PayPal Subscription Plan
 */
export const createPaypalSubscriptionPlan = async (req: any, res: any) => {
    try {
        const { tierId, isYearly, couponCode } = req.body;
        // Previous active subscriptions are automatically cancelled in fulfillCompletedPayment.
        const tier: any = Object.values(PRICING_TIERS).find(t => t.id === tierId);
        if (!tier) return res.status(400).json({ error: 'Invalid tier' });
        let price = isYearly ? tier.priceYearly : tier.price;

        const couponResult = await validateCoupon(couponCode, price, 'USD');
        if (!couponResult.valid && couponCode) {
            return res.status(400).json({ error: couponResult.error });
        }
        price = Math.max(0, price - couponResult.discount);

        const planKey = `paypal:${tierId}:${isYearly ? 'yearly' : 'monthly'}:USD${couponResult.valid && couponResult.discount > 0 ? ':'+couponCode.toUpperCase() : ''}`;

        // Check if plan exists in database
        const dbPlan = await pool.query(
            `SELECT provider_plan_id FROM billing_plans WHERE plan_key = $1 AND provider = 'paypal'`,
            [planKey]
        );
        if (dbPlan.rows.length > 0) {
            return res.json({ success: true, planId: dbPlan.rows[0].provider_plan_id });
        }

        const authRes = await getPaypalAccessToken();
        if (!authRes || !authRes.accessToken) {
            if (process.env.ALLOW_MOCK_PAYMENTS === 'true') {
                console.warn('PayPal not configured. Returning development mock subscription plan ID.');
                return res.json({ success: true, planId: `MOCK_PAYPAL_PLAN_${planKey}`, isMock: true });
            }
            return res.status(503).json({ error: 'PayPal API credentials not configured for recurring subscriptions.' });
        }

        const { accessToken, baseUrl } = authRes;
        const headers = {
            'Authorization': `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
            'Prefer': 'return=representation',
            'PayPal-Request-Id': crypto.createHash('sha256').update(`${planKey}:product`).digest('hex').slice(0, 36)
        };

        // 1. Create Product
        const prodRes = await fetch(`${baseUrl}/v1/catalogs/products`, {
            method: 'POST',
            headers,
            body: JSON.stringify({
                name: `Sceneity ${tier.name}`,
                description: `AI SaaS Subscription Tier: ${tier.name}`,
                type: 'SERVICE',
                category: 'SOFTWARE'
            })
        });
        const prodData: any = await prodRes.json();
        if (!prodRes.ok || !prodData.id) {
            throw new Error(prodData.message || 'Failed to create PayPal product');
        }

        // 2. Create Plan
        const planRes = await fetch(`${baseUrl}/v1/billing/plans`, {
            method: 'POST',
            headers: {
                ...headers,
                'PayPal-Request-Id': crypto.createHash('sha256').update(`${planKey}:plan`).digest('hex').slice(0, 36)
            },
            body: JSON.stringify({
                product_id: prodData.id,
                name: `Sceneity ${tier.name} (${isYearly ? 'Yearly' : 'Monthly'})`,
                description: `Recurring subscription for ${tier.name}`,
                status: 'ACTIVE',
                billing_cycles: [
                    {
                        frequency: {
                            interval_unit: isYearly ? 'YEAR' : 'MONTH',
                            interval_count: 1
                        },
                        tenure_type: 'REGULAR',
                        sequence: 1,
                        total_cycles: 0,
                        pricing_scheme: {
                            fixed_price: {
                                value: Number(price).toFixed(2),
                                currency_code: 'USD'
                            }
                        }
                    }
                ],
                payment_preferences: {
                    auto_bill_outstanding: true,
                    setup_fee: { value: '0', currency_code: 'USD' },
                    setup_fee_failure_action: 'CONTINUE',
                    payment_failure_threshold: 3
                }
            })
        });
        const planData: any = await planRes.json();
        if (!planRes.ok || !planData.id) {
            throw new Error(planData.message || 'Failed to create PayPal billing plan');
        }

        await pool.query(
            `INSERT INTO billing_plans (plan_key, provider, provider_plan_id)
             VALUES ($1, 'paypal', $2)
             ON CONFLICT (plan_key) DO UPDATE SET provider_plan_id = EXCLUDED.provider_plan_id`,
            [planKey, planData.id]
        );

        return res.json({ success: true, planId: planData.id });
    } catch (err: any) {
        console.error('Create PayPal subscription plan error:', err);
        return res.status(500).json({ error: err.message || 'Server error creating subscription plan' });
    }
};

/**
 * Verify and record PayPal Subscription
 */
export const verifyPaypalSubscription = async (req: any, res: any) => {
    try {
        const { subscriptionId, tierId, isYearly, billingAddress } = req.body;
        const userId = req.user.id;

        if (!subscriptionId || !tierId) {
            return res.status(400).json({ error: 'Missing subscription details' });
        }

        const tierConfig = getTierById(tierId);
        if (!tierConfig) {
            return res.status(400).json({ error: 'Invalid tier ID' });
        }

        const planKey = `paypal:${tierId}:${isYearly ? 'yearly' : 'monthly'}:USD`;
        const expectedPlan = await pool.query(
            `SELECT provider_plan_id FROM billing_plans WHERE plan_key = $1 AND provider = 'paypal'`,
            [planKey]
        );
        if (!expectedPlan.rowCount && !subscriptionId.startsWith('MOCK_')) {
            return res.status(400).json({ error: 'PayPal billing plan is not registered' });
        }

        let customerId = `paypal_cust_${userId.slice(0, 8)}`;
        let status = 'active';
        let providerPlanId = expectedPlan.rows[0]?.provider_plan_id || null;

        if (subscriptionId.startsWith('MOCK_')) {
            if (process.env.ALLOW_MOCK_PAYMENTS !== 'true') {
                return res.status(403).json({ error: 'Mock payments are disabled' });
            }
        } else {
            const authRes = await getPaypalAccessToken();
            if (!authRes?.accessToken) return res.status(503).json({ error: 'PayPal verification unavailable' });
            const subRes = await fetch(`${authRes.baseUrl}/v1/billing/subscriptions/${subscriptionId}`, {
                headers: { 'Authorization': `Bearer ${authRes.accessToken}` }
            });
            if (!subRes.ok) return res.status(400).json({ error: 'Unable to verify PayPal subscription' });
            const subData: any = await subRes.json();
            providerPlanId = subData.plan_id;
            if (providerPlanId !== expectedPlan.rows[0].provider_plan_id) {
                return res.status(400).json({ error: 'PayPal subscription plan does not match the selected tier' });
            }
            status = String(subData.status || '').toLowerCase();
            if (!['active', 'approved'].includes(status)) {
                return res.status(400).json({ error: `PayPal subscription is ${status || 'not active'}` });
            }
            customerId = subData.subscriber?.payer_id || subData.subscriber?.email_address || customerId;
        }

        const client = await pool.connect();
        try {
            await client.query('BEGIN');
            const rawPlan = `${tierId}${isYearly ? '_yearly' : ''}`;
            const amount = Math.round(Number(isYearly ? tierConfig.priceYearly : tierConfig.price) * 100);
            const metadata = {
                plan: rawPlan,
                type: 'subscription',
                yearly: Boolean(isYearly),
                credits: Number(tierConfig.monthlyCredits || tierConfig.credits || 0),
                providerPlanId
            };
            const paymentResult = await client.query(
                `INSERT INTO payments
                    (user_id, provider, provider_order_id, provider_subscription_id, amount, currency,
                     payment_type, status, metadata, paid_at, auto_renew, idempotency_key)
                 VALUES ($1, 'paypal', $2, $2, $3, 'USD', 'subscription', 'completed', $4::jsonb, NOW(), TRUE, $5)
                 ON CONFLICT (idempotency_key) WHERE idempotency_key IS NOT NULL
                 DO UPDATE SET updated_at = NOW()
                 RETURNING *, (xmax = 0) AS inserted`,
                [userId, subscriptionId, amount, JSON.stringify(metadata), `paypal:subscription:${subscriptionId}:initial`]
            );
            if (!paymentResult.rows[0].inserted) {
                await client.query('ROLLBACK');
                return res.json({ success: true, subscriptionId, status, alreadyProcessed: true });
            }
            const fulfillment = await fulfillCompletedPayment(client, paymentResult.rows[0], { providerSubscriptionId: subscriptionId });
            await client.query(
                `UPDATE subscriptions SET paypal_customer_id = $1, status = $2, updated_at = NOW()
                 WHERE paypal_subscription_id = $3`,
                [customerId, status, subscriptionId]
            );

            await client.query('COMMIT');
            return res.json({ success: true, subscriptionId, status, fulfillment });
        } catch (error) {
            await client.query('ROLLBACK').catch(() => {});
            throw error;
        } finally {
            client.release();
        }
    } catch (err: any) {
        console.error('Verify PayPal subscription error:', err);
        return res.status(500).json({ error: err.message || 'Server error verifying subscription' });
    }
};

/**
 * Webhook handler for async events (PayPal & Razorpay)
 */
const legacyHandleWebhook = async (req: any, res: any) => {
    try {
        const bodyStr = Buffer.isBuffer(req.body) ? req.body.toString('utf8') : JSON.stringify(req.body || {});
        const event = typeof req.body === 'object' && !Buffer.isBuffer(req.body) ? req.body : JSON.parse(bodyStr || '{}');

        const eventType = event.event_type || event.event || '';
        console.log(`📡 Webhook received: ${eventType}`);

        if (eventType.startsWith('BILLING.SUBSCRIPTION.') || eventType === 'PAYMENT.SALE.COMPLETED' || eventType === 'PAYMENT.SALE.DENIED') {
            // PayPal Subscription events
            const resource = event.resource || {};
            const subId = resource.id || resource.billing_agreement_id;

            if (subId) {
                if (eventType === 'BILLING.SUBSCRIPTION.ACTIVATED' || eventType === 'BILLING.SUBSCRIPTION.CREATED') {
                    await pool.query(`UPDATE subscriptions SET status = 'active', updated_at = NOW() WHERE paypal_subscription_id = $1`, [subId]);
                } else if (eventType === 'PAYMENT.SALE.COMPLETED') {
                    // Monthly recurring payment completed -> Renew credits automatically!
                    const subRes = await pool.query(`SELECT user_id, plan FROM subscriptions WHERE paypal_subscription_id = $1`, [subId]);
                    if (subRes.rows.length > 0) {
                        const { user_id, plan } = subRes.rows[0];
                        const basePlanId = plan?.replace('_yearly', '');
                        const isYearly = plan?.includes('_yearly');
                        const tierConfig = getTierById(basePlanId);
                        const planCredits = tierConfig ? (tierConfig.credits || 0) : 0;
                        const durationDays = isYearly ? 365 : 30;

                        await pool.query(
                            `UPDATE subscriptions SET status = 'active', next_billing_date = NOW() + INTERVAL '1 day' * $1, updated_at = NOW() WHERE paypal_subscription_id = $2`,
                            [durationDays, subId]
                        );

                        await pool.query(
                            `UPDATE users SET credits = COALESCE(credits, 0) + $1, subscription_expires_at = NOW() + INTERVAL '1 day' * $2 WHERE id = $3`,
                            [planCredits, durationDays, user_id]
                        );

                        await pool.query(
                            `INSERT INTO credit_transactions (user_id, amount, type, reason) VALUES ($1, $2, 'credit', $3)`,
                            [user_id, planCredits, `subscription_renewal:${basePlanId}`]
                        );
                        console.log(`✅ Renewed credits (${planCredits}) for user ${user_id} via webhook ${subId}`);
                    }
                } else if (eventType === 'PAYMENT.SALE.DENIED' || eventType === 'BILLING.SUBSCRIPTION.PAYMENT.FAILED') {
                    await pool.query(`UPDATE subscriptions SET status = 'suspended', updated_at = NOW() WHERE paypal_subscription_id = $1`, [subId]);
                    const subRes = await pool.query(`SELECT user_id FROM subscriptions WHERE paypal_subscription_id = $1`, [subId]);
                    if (subRes.rows.length > 0) {
                        await pool.query(`UPDATE users SET subscription_tier = 'free' WHERE id = $1`, [subRes.rows[0].user_id]);
                        console.log(`⚠️ Suspended subscription and reverted user ${subRes.rows[0].user_id} to free tier due to payment failure`);
                    }
                } else if (eventType === 'BILLING.SUBSCRIPTION.CANCELLED' || eventType === 'BILLING.SUBSCRIPTION.SUSPENDED' || eventType === 'BILLING.SUBSCRIPTION.EXPIRED') {
                    const newStatus = eventType.includes('CANCELLED') ? 'cancelled' : (eventType.includes('SUSPENDED') ? 'suspended' : 'expired');
                    await pool.query(`UPDATE subscriptions SET status = $1, cancel_at = NOW(), updated_at = NOW() WHERE paypal_subscription_id = $2`, [newStatus, subId]);
                    if (newStatus === 'expired') {
                        const subRes = await pool.query(`SELECT user_id FROM subscriptions WHERE paypal_subscription_id = $1`, [subId]);
                        if (subRes.rows.length > 0) {
                            await pool.query(`UPDATE users SET subscription_tier = 'free' WHERE id = $1`, [subRes.rows[0].user_id]);
                        }
                    }
                }
            }
        } else if (eventType.startsWith('subscription.')) {
            // Razorpay Subscription events
            const payload = event.payload?.subscription?.entity || {};
            const rzpSubId = payload.id;
            if (rzpSubId) {
                if (eventType === 'subscription.charged') {
                    const subRes = await pool.query(`SELECT user_id, plan FROM subscriptions WHERE razorpay_subscription_id = $1`, [rzpSubId]);
                    if (subRes.rows.length > 0) {
                        const { user_id, plan } = subRes.rows[0];
                        const basePlanId = plan?.replace('_yearly', '');
                        const isYearly = plan?.includes('_yearly');
                        const tierConfig = getTierById(basePlanId);
                        const planCredits = tierConfig ? (tierConfig.credits || 0) : 0;
                        const durationDays = isYearly ? 365 : 30;

                        await pool.query(
                            `UPDATE subscriptions SET status = 'active', next_billing_date = NOW() + INTERVAL '1 day' * $1, updated_at = NOW() WHERE razorpay_subscription_id = $2`,
                            [durationDays, rzpSubId]
                        );
                        await pool.query(`UPDATE users SET credits = COALESCE(credits, 0) + $1, subscription_expires_at = NOW() + INTERVAL '1 day' * $2 WHERE id = $3`, [planCredits, durationDays, user_id]);
                        await pool.query(`INSERT INTO credit_transactions (user_id, amount, type, reason) VALUES ($1, $2, 'credit', $3)`, [user_id, planCredits, `subscription_renewal:${basePlanId}`]);
                    }
                } else if (eventType === 'subscription.cancelled' || eventType === 'subscription.halted') {
                    const newStatus = eventType.includes('cancelled') ? 'cancelled' : 'suspended';
                    await pool.query(`UPDATE subscriptions SET status = $1, cancel_at = NOW(), updated_at = NOW() WHERE razorpay_subscription_id = $2`, [newStatus, rzpSubId]);
                }
            }
        }

        res.json({ received: true });
    } catch (err) {
        console.error('Webhook error:', err);
        res.status(500).json({ error: 'Webhook processing failed' });
    }
};

const allowUnverifiedWebhooks = process.env.ALLOW_UNVERIFIED_WEBHOOKS === 'true';

const verifyIncomingWebhook = async (req: any, event: any) => {
    const requestPath = String(req.originalUrl || req.path || '').toLowerCase();
    const eventType = String(event.event_type || event.event || '');
    const provider = requestPath.includes('paypal') || eventType.startsWith('BILLING.') || eventType.startsWith('PAYMENT.SALE')
        ? 'paypal'
        : 'razorpay';
    const rawBody = req.rawBody || (Buffer.isBuffer(req.body) ? req.body : null);

    if (provider === 'razorpay') {
        const signature = req.get('x-razorpay-signature');
        const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
        if (!rawBody || !signature || !secret) {
            return { valid: allowUnverifiedWebhooks, provider, error: 'Razorpay webhook verification is not configured' };
        }
        const expected = crypto.createHmac('sha256', secret).update(rawBody).digest('hex');
        return { valid: safeCompareSignatures(expected, signature), provider, error: 'Invalid Razorpay webhook signature' };
    }

    const webhookId = process.env.PAYPAL_WEBHOOK_ID;
    const auth = await getPaypalAccessToken();
    if (!webhookId || !auth?.accessToken) {
        return { valid: allowUnverifiedWebhooks, provider, error: 'PayPal webhook verification is not configured' };
    }
    const verification = await fetch(`${auth.baseUrl}/v1/notifications/verify-webhook-signature`, {
        method: 'POST',
        headers: {
            Authorization: `Bearer ${auth.accessToken}`,
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            auth_algo: req.get('paypal-auth-algo'),
            cert_url: req.get('paypal-cert-url'),
            transmission_id: req.get('paypal-transmission-id'),
            transmission_sig: req.get('paypal-transmission-sig'),
            transmission_time: req.get('paypal-transmission-time'),
            webhook_id: webhookId,
            webhook_event: event
        })
    });
    const verificationData: any = await verification.json().catch(() => ({}));
    return {
        valid: verification.ok && verificationData.verification_status === 'SUCCESS',
        provider,
        error: 'Invalid PayPal webhook signature'
    };
};

const renewSubscriptionFromWebhook = async (db: any, subscription: any, provider: any, eventId: any, event: any) => {
    const recentInitialPayment = await db.query(
        `SELECT id FROM payments
         WHERE user_id = $1 AND provider_subscription_id = $2 AND payment_type = 'subscription'
           AND status = 'completed' AND paid_at >= NOW() - INTERVAL '1 day'
         LIMIT 1`,
        [subscription.user_id, subscription.paypal_subscription_id || subscription.razorpay_subscription_id]
    );
    if (recentInitialPayment.rowCount && subscription.current_period_end && new Date(subscription.current_period_end) > new Date()) {
        return { renewed: false, initialPaymentAlreadyApplied: true };
    }

    const plan = String(subscription.plan || 'free');
    const basePlanId = plan.replace('_yearly', '');
    const tier = getTierById(basePlanId);
    if (!tier || basePlanId === 'free') throw new Error('Subscription plan is invalid');
    const billingPeriod = subscription.billing_period || getBillingPeriod(plan);
    const periodEnd = addPeriod(billingPeriod);
    const creditPeriodEnd = addPeriod('monthly');
    const providerSubscriptionId = subscription.paypal_subscription_id || subscription.razorpay_subscription_id;
    const paymentEntity = event.payload?.payment?.entity || event.resource || {};
    const providerAmount = provider === 'razorpay'
        ? Number(paymentEntity.amount || 0)
        : Math.round(Number(paymentEntity.amount?.total || paymentEntity.amount?.value || tier.price || 0) * 100);
    const currency = provider === 'razorpay'
        ? String(paymentEntity.currency || 'INR').toUpperCase()
        : String(paymentEntity.amount?.currency || paymentEntity.amount?.currency_code || 'USD').toUpperCase();
    const paymentId = paymentEntity.id || `${providerSubscriptionId}:${eventId}`;
    const planCredits = Number(subscription.plan_credits || tier.monthlyCredits || tier.credits || 0);
    const metadata = { plan, type: 'subscription', credits: planCredits, yearly: billingPeriod === 'yearly', renewalEventId: eventId };
    const paymentResult = await db.query(
        `INSERT INTO payments
            (user_id, provider, provider_order_id, provider_payment_id, provider_subscription_id,
             amount, currency, payment_type, status, metadata, paid_at, auto_renew, idempotency_key)
         VALUES ($1, $2, $3, $4, $3, $5, $6, 'subscription', 'completed', $7::jsonb, NOW(), TRUE, $8)
         ON CONFLICT (idempotency_key) WHERE idempotency_key IS NOT NULL DO NOTHING
         RETURNING id`,
        [subscription.user_id, provider, providerSubscriptionId, paymentId, providerAmount, currency, JSON.stringify(metadata), `${provider}:webhook:${eventId}`]
    );
    if (!paymentResult.rowCount) return { renewed: false, duplicate: true };

    await expireActiveSubscriptionCredits(db, subscription.user_id);
    const grant = await grantCreditBucket(db, {
        userId: subscription.user_id,
        amount: planCredits,
        source: 'subscription',
        paymentId: paymentResult.rows[0].id,
        subscriptionId: subscription.id,
        expiresAt: creditPeriodEnd,
        idempotencyKey: `subscription:${providerSubscriptionId}:renewal:${eventId}`,
        reason: `subscription_renewal:${basePlanId}`,
        metadata
    });
    await db.query(
        `UPDATE subscriptions SET status = 'active', current_period_start = NOW(), current_period_end = $1,
             next_billing_date = $1, cancel_at_period_end = FALSE, cancel_at = NULL, updated_at = NOW()
         WHERE id = $2`,
        [periodEnd, subscription.id]
    );
    await db.query(
        `UPDATE users SET subscription_tier = $1, subscription_expires_at = $2,
             next_credit_reset_at = $3, subscription_provider = $4, updated_at = NOW()
         WHERE id = $5`,
        [basePlanId, periodEnd, creditPeriodEnd, provider, subscription.user_id]
    );
    return { renewed: grant.granted, credits: planCredits };
};

export async function cancelSubscriptionHelper(subscription: any, db = pool) {
    if (subscription.provider === 'razorpay' && subscription.razorpay_subscription_id) {
        const rzpInstance = getRazorpay();
        if (rzpInstance) {
            try {
                await rzpInstance.subscriptions.cancel(subscription.razorpay_subscription_id, { cancel_at_cycle_end: 0 });
            } catch (err: any) {
                console.warn('Razorpay cancel warning:', err.message);
            }
        }
    } else if (subscription.provider === 'paypal' && subscription.paypal_subscription_id) {
        const auth = await getPaypalAccessToken();
        if (auth?.accessToken) {
            try {
                const cancelResponse = await fetch(`${auth.baseUrl}/v1/billing/subscriptions/${subscription.paypal_subscription_id}/cancel`, {
                    method: 'POST',
                    headers: { Authorization: `Bearer ${auth.accessToken}`, 'Content-Type': 'application/json' },
                    body: JSON.stringify({ reason: 'Replaced by a new subscription plan' })
                });
                if (!cancelResponse.ok && cancelResponse.status !== 204) {
                    console.warn('PayPal cancel warning', await cancelResponse.text());
                }
            } catch (err: any) {
                console.warn('PayPal cancel exception:', err.message);
            }
        }
    }

    const cancelAt = new Date();
    await db.query(
        `UPDATE subscriptions SET cancel_at_period_end = FALSE, cancel_at = $1,
             status = CASE WHEN status = 'pending' THEN 'cancelled' ELSE status END, updated_at = NOW()
         WHERE id = $2`,
        [cancelAt, subscription.id]
    );
    return cancelAt;
};

export const cancelSubscription = async (req: any, res: any) => {
    try {
        const userId = req.user.id;
        const result = await pool.query(
            `SELECT * FROM subscriptions
             WHERE user_id = $1 AND status IN ('active', 'authenticated', 'pending')
             ORDER BY created_at DESC LIMIT 1`,
            [userId]
        );
        if (!result.rowCount) return res.status(404).json({ error: 'No active subscription found' });
        const subscription = result.rows[0];

        const cancelAt = await cancelSubscriptionHelper(subscription);
        res.json({ success: true, cancelAt, accessUntil: cancelAt });
    } catch (err: any) {
        console.error('Cancel subscription error:', err);
        res.status(500).json({ error: err.message || 'Failed to cancel subscription' });
    }
};


export const handleWebhook = async (req: any, res: any) => {
    let webhookRecordId = null;
    try {
        const rawBody = req.rawBody || (Buffer.isBuffer(req.body) ? req.body : null);
        const event = Buffer.isBuffer(req.body)
            ? JSON.parse(req.body.toString('utf8') || '{}')
            : req.body || (rawBody ? JSON.parse(rawBody.toString('utf8') || '{}') : {});
        const verification = await verifyIncomingWebhook(req, event);
        if (!verification.valid) return res.status(401).json({ error: verification.error });

        const provider = verification.provider;
        const eventType = String(event.event_type || event.event || 'unknown');
        const eventId = String(
            event.id
            || req.get('x-razorpay-event-id')
            || crypto.createHash('sha256').update(rawBody || JSON.stringify(event)).digest('hex')
        );
        const webhookResult = await pool.query(
            `INSERT INTO billing_webhook_events (provider, event_id, event_type, payload)
             VALUES ($1, $2, $3, $4::jsonb)
             ON CONFLICT (provider, event_id) DO NOTHING
             RETURNING id`,
            [provider, eventId, eventType, JSON.stringify(event)]
        );
        if (!webhookResult.rowCount) return res.json({ received: true, duplicate: true });
        webhookRecordId = webhookResult.rows[0].id;

        const client = await pool.connect();
        try {
            await client.query('BEGIN');
            if (provider === 'paypal') {
                const resource = event.resource || {};
                const providerSubscriptionId = resource.billing_agreement_id || resource.id;
                const subscriptionResult = providerSubscriptionId
                    ? await client.query('SELECT * FROM subscriptions WHERE paypal_subscription_id = $1 FOR UPDATE', [providerSubscriptionId])
                    : { rows: [] };
                const subscription = subscriptionResult.rows[0];

                if (eventType === 'PAYMENT.SALE.COMPLETED' && subscription) {
                    await renewSubscriptionFromWebhook(client, subscription, provider, eventId, event);
                } else if (eventType === 'BILLING.SUBSCRIPTION.ACTIVATED' && subscription) {
                    await client.query("UPDATE subscriptions SET status = 'active', updated_at = NOW() WHERE id = $1", [subscription.id]);
                } else if (['PAYMENT.SALE.DENIED', 'BILLING.SUBSCRIPTION.PAYMENT.FAILED', 'BILLING.SUBSCRIPTION.SUSPENDED'].includes(eventType) && subscription) {
                    await expireActiveSubscriptionCredits(client, subscription.user_id);
                    await client.query("UPDATE subscriptions SET status = 'suspended', updated_at = NOW() WHERE id = $1", [subscription.id]);
                    await client.query("UPDATE users SET subscription_tier = 'free', subscription_expires_at = NOW(), updated_at = NOW() WHERE id = $1", [subscription.user_id]);
                } else if (['BILLING.SUBSCRIPTION.CANCELLED', 'BILLING.SUBSCRIPTION.EXPIRED'].includes(eventType) && subscription) {
                    const status = eventType.endsWith('EXPIRED') ? 'expired' : 'cancelled';
                    await client.query('UPDATE subscriptions SET status = $1, cancel_at_period_end = TRUE, cancel_at = COALESCE(cancel_at, current_period_end, NOW()), updated_at = NOW() WHERE id = $2', [status, subscription.id]);
                    if (!subscription.current_period_end || new Date(subscription.current_period_end) <= new Date()) {
                        await expireActiveSubscriptionCredits(client, subscription.user_id);
                        await client.query("UPDATE users SET subscription_tier = 'free', subscription_expires_at = NOW(), updated_at = NOW() WHERE id = $1", [subscription.user_id]);
                    }
                }
            } else {
                const subscriptionEntity = event.payload?.subscription?.entity || {};
                const providerSubscriptionId = subscriptionEntity.id;
                const subscriptionResult = providerSubscriptionId
                    ? await client.query('SELECT * FROM subscriptions WHERE razorpay_subscription_id = $1 FOR UPDATE', [providerSubscriptionId])
                    : { rows: [] };
                const subscription = subscriptionResult.rows[0];

                if (eventType === 'subscription.charged' && subscription) {
                    await renewSubscriptionFromWebhook(client, subscription, provider, eventId, event);
                } else if (['subscription.authenticated', 'subscription.activated'].includes(eventType) && subscription) {
                    await client.query("UPDATE subscriptions SET status = 'active', updated_at = NOW() WHERE id = $1", [subscription.id]);
                } else if (['subscription.halted', 'subscription.paused'].includes(eventType) && subscription) {
                    await expireActiveSubscriptionCredits(client, subscription.user_id);
                    await client.query("UPDATE subscriptions SET status = 'suspended', updated_at = NOW() WHERE id = $1", [subscription.id]);
                    await client.query("UPDATE users SET subscription_tier = 'free', subscription_expires_at = NOW(), updated_at = NOW() WHERE id = $1", [subscription.user_id]);
                } else if (eventType === 'subscription.cancelled' && subscription) {
                    await client.query("UPDATE subscriptions SET status = 'cancelled', cancel_at_period_end = TRUE, cancel_at = COALESCE(cancel_at, current_period_end, NOW()), updated_at = NOW() WHERE id = $1", [subscription.id]);
                } else if (['payment.captured', 'order.paid'].includes(eventType)) {
                    const paymentEntity = event.payload?.payment?.entity || {};
                    const orderEntity = event.payload?.order?.entity || {};
                    const orderId = paymentEntity.order_id || orderEntity.id;
                    const providerPaymentId = paymentEntity.id || null;
                    if (orderId) {
                        const paymentResult = await client.query(
                            `UPDATE payments SET status = 'completed', provider_payment_id = COALESCE($1, provider_payment_id),
                                 paid_at = NOW(), updated_at = NOW()
                             WHERE provider = 'razorpay' AND provider_order_id = $2 AND status = 'pending'
                             RETURNING *`,
                            [providerPaymentId, orderId]
                        );
                        if (paymentResult.rowCount) await fulfillCompletedPayment(client, paymentResult.rows[0]);
                    }
                }
            }

            await client.query(
                `UPDATE billing_webhook_events SET status = 'processed', processed_at = NOW(), updated_at = NOW() WHERE id = $1`,
                [webhookRecordId]
            );
            await client.query('COMMIT');
        } catch (error) {
            await client.query('ROLLBACK').catch(() => {});
            throw error;
        } finally {
            client.release();
        }
        res.json({ received: true });
    } catch (err: any) {
        if (webhookRecordId) {
            await pool.query(
                `UPDATE billing_webhook_events SET status = 'failed', error = $1, updated_at = NOW() WHERE id = $2`,
                [String(err.message || err).slice(0, 2000), webhookRecordId]
            ).catch(() => {});
        }
        console.error('Webhook error:', err);
        res.status(500).json({ error: 'Webhook processing failed' });
    }
};

export default {
    getPricing,
    getBillingInfo,
    getBillingHistory,
    getCredits,
    createCheckoutSession,
    verifyPayment,
    handleWebhook,
    createPaypalOrder,
    capturePaypalOrder,
    createPaypalSubscriptionPlan,
    verifyPaypalSubscription,
    cancelSubscription
};











