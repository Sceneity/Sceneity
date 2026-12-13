-- ─────────────────────────────────────────────────────────────────────────────
-- Migration: 20261010_ai_generations_production_pipeline.sql
-- Description: Production-ready unified AI generation pipeline, outbox pattern,
--              transactional reservations, and audit ledger.
-- ─────────────────────────────────────────────────────────────────────────────

BEGIN;

-- 1. Create or extend generation_outbox for transactional queue dispatch
CREATE TABLE IF NOT EXISTS generation_outbox (
    id BIGSERIAL PRIMARY KEY,
    generation_id VARCHAR(100) NOT NULL,
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    event_type VARCHAR(100) NOT NULL DEFAULT 'generation.requested',
    payload JSONB NOT NULL DEFAULT '{}'::jsonb,
    attempts INT NOT NULL DEFAULT 0,
    published_at TIMESTAMPTZ,
    last_error_code VARCHAR(100),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_generation_outbox_event UNIQUE (generation_id, event_type)
);

CREATE INDEX IF NOT EXISTS idx_generation_outbox_pending
    ON generation_outbox (id)
    WHERE published_at IS NULL;

-- 2. Create or extend ai_generations with strict status lifecycle & idempotency
CREATE TABLE IF NOT EXISTS ai_generations (
    id VARCHAR(100) PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    project_id VARCHAR(100),
    provider VARCHAR(50) NOT NULL,
    capability VARCHAR(50) NOT NULL,
    model VARCHAR(100) NOT NULL,
    status VARCHAR(30) NOT NULL DEFAULT 'queued'
        CHECK (status IN ('queued', 'running', 'awaiting_provider', 'succeeded', 'failed', 'cancelled')),
    prompt TEXT NOT NULL,
    input JSONB NOT NULL DEFAULT '{}'::jsonb,
    output JSONB,
    estimated_credits INT NOT NULL DEFAULT 0 CHECK (estimated_credits >= 0),
    actual_credits INT CHECK (actual_credits IS NULL OR actual_credits >= 0),
    reservation_transaction_id UUID,
    provider_job_id VARCHAR(255),
    error_code VARCHAR(100),
    error_message TEXT,
    idempotency_key VARCHAR(200) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_ai_generations_user_idempotency UNIQUE (user_id, idempotency_key)
);

CREATE INDEX IF NOT EXISTS idx_ai_generations_user_created
    ON ai_generations (user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_ai_generations_status
    ON ai_generations (status, created_at);

CREATE INDEX IF NOT EXISTS idx_ai_generations_provider_job
    ON ai_generations (provider_job_id)
    WHERE provider_job_id IS NOT NULL;

-- 3. Dedicated AI Credit Ledger for atomic reserve, settle, and release audit trail
CREATE TABLE IF NOT EXISTS ai_credit_ledger (
    id BIGSERIAL PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    generation_id VARCHAR(100) NOT NULL REFERENCES ai_generations(id) ON DELETE CASCADE,
    entry_type VARCHAR(20) NOT NULL CHECK (entry_type IN ('reserve', 'settle', 'release')),
    amount INT NOT NULL CHECK (amount >= 0),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_ai_credit_ledger_entry UNIQUE (generation_id, entry_type)
);

CREATE INDEX IF NOT EXISTS idx_ai_credit_ledger_user ON ai_credit_ledger (user_id);
CREATE INDEX IF NOT EXISTS idx_ai_credit_ledger_generation ON ai_credit_ledger (generation_id);

COMMIT;
