BEGIN;

CREATE EXTENSION IF NOT EXISTS pgcrypto;

ALTER TABLE payments ADD COLUMN IF NOT EXISTS provider_subscription_id VARCHAR(255);
ALTER TABLE payments ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW();
ALTER TABLE payments ADD COLUMN IF NOT EXISTS idempotency_key VARCHAR(255);
ALTER TABLE payments ALTER COLUMN idempotency_key TYPE VARCHAR(255) USING idempotency_key::text;
ALTER TABLE payments ADD COLUMN IF NOT EXISTS invoice_url TEXT;
ALTER TABLE payments ADD COLUMN IF NOT EXISTS auto_renew BOOLEAN NOT NULL DEFAULT FALSE;

ALTER TABLE subscriptions ADD COLUMN IF NOT EXISTS billing_period VARCHAR(20) NOT NULL DEFAULT 'monthly';
ALTER TABLE subscriptions ADD COLUMN IF NOT EXISTS plan_credits BIGINT NOT NULL DEFAULT 0;
ALTER TABLE subscriptions ADD COLUMN IF NOT EXISTS cancel_at_period_end BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE subscriptions ADD COLUMN IF NOT EXISTS current_period_start TIMESTAMPTZ;
ALTER TABLE subscriptions ADD COLUMN IF NOT EXISTS current_period_end TIMESTAMPTZ;
ALTER TABLE subscriptions ADD COLUMN IF NOT EXISTS provider_plan_id VARCHAR(255);

ALTER TABLE credit_transactions ADD COLUMN IF NOT EXISTS grant_id UUID;
ALTER TABLE credit_transactions ADD COLUMN IF NOT EXISTS payment_id UUID;
ALTER TABLE credit_transactions ADD COLUMN IF NOT EXISTS service VARCHAR(80);
ALTER TABLE credit_transactions ADD COLUMN IF NOT EXISTS metadata JSONB NOT NULL DEFAULT '{}'::jsonb;
ALTER TABLE credit_transactions ADD COLUMN IF NOT EXISTS idempotency_key VARCHAR(255);

ALTER TABLE usage_logs ADD COLUMN IF NOT EXISTS service VARCHAR(80);
ALTER TABLE usage_logs ADD COLUMN IF NOT EXISTS credit_transaction_id UUID;

CREATE TABLE IF NOT EXISTS credit_grants (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    payment_id UUID REFERENCES payments(id) ON DELETE SET NULL,
    subscription_id UUID REFERENCES subscriptions(id) ON DELETE SET NULL,
    source VARCHAR(40) NOT NULL,
    service VARCHAR(80),
    credits_granted BIGINT NOT NULL CHECK (credits_granted > 0),
    credits_remaining BIGINT NOT NULL CHECK (credits_remaining >= 0),
    status VARCHAR(30) NOT NULL DEFAULT 'active',
    expires_at TIMESTAMPTZ,
    idempotency_key VARCHAR(255) NOT NULL,
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (idempotency_key)
);

CREATE TABLE IF NOT EXISTS credit_consumptions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    grant_id UUID REFERENCES credit_grants(id) ON DELETE SET NULL,
    credit_transaction_id UUID REFERENCES credit_transactions(id) ON DELETE SET NULL,
    amount BIGINT NOT NULL CHECK (amount > 0),
    service VARCHAR(80),
    reason TEXT,
    model VARCHAR(255),
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS billing_webhook_events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    provider VARCHAR(40) NOT NULL,
    event_id VARCHAR(255) NOT NULL,
    event_type VARCHAR(120) NOT NULL,
    status VARCHAR(30) NOT NULL DEFAULT 'processing',
    payload JSONB NOT NULL DEFAULT '{}'::jsonb,
    error TEXT,
    processed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (provider, event_id)
);

CREATE INDEX IF NOT EXISTS idx_credit_grants_user_active ON credit_grants (user_id, status, expires_at);
CREATE INDEX IF NOT EXISTS idx_credit_grants_user_service ON credit_grants (user_id, service, credits_remaining);
CREATE INDEX IF NOT EXISTS idx_credit_grants_payment ON credit_grants (payment_id);
CREATE INDEX IF NOT EXISTS idx_credit_consumptions_user_created ON credit_consumptions (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_credit_consumptions_grant ON credit_consumptions (grant_id);
CREATE UNIQUE INDEX IF NOT EXISTS idx_credit_transactions_user_idempotency
    ON credit_transactions (user_id, idempotency_key) WHERE idempotency_key IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_billing_webhook_events_created ON billing_webhook_events (created_at DESC);
CREATE UNIQUE INDEX IF NOT EXISTS idx_payments_provider_order_unique ON payments (provider, provider_order_id) WHERE provider_order_id IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS idx_payments_idempotency_unique ON payments (idempotency_key) WHERE idempotency_key IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS idx_subscriptions_paypal_unique ON subscriptions (paypal_subscription_id) WHERE paypal_subscription_id IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS idx_subscriptions_razorpay_unique ON subscriptions (razorpay_subscription_id) WHERE razorpay_subscription_id IS NOT NULL;

COMMIT;
