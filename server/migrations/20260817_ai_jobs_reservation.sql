BEGIN;

CREATE TABLE IF NOT EXISTS ai_jobs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    client_request_id VARCHAR(255),
    type VARCHAR(100) NOT NULL,
    status VARCHAR(30) NOT NULL DEFAULT 'pending',
    estimated_cost BIGINT NOT NULL DEFAULT 0,
    actual_cost BIGINT,
    reservation_transaction_id UUID,
    provider VARCHAR(100),
    provider_job_id VARCHAR(255),
    record_id UUID,
    input JSONB DEFAULT '{}'::jsonb,
    output JSONB DEFAULT '{}'::jsonb,
    error JSONB,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    started_at TIMESTAMPTZ,
    completed_at TIMESTAMPTZ,
    CONSTRAINT ai_job_status CHECK (
        status IN ('pending', 'reserved', 'processing', 'completed', 'failed', 'cancelled')
    )
);

-- Idempotency: one client_request_id per user
CREATE UNIQUE INDEX IF NOT EXISTS idx_ai_jobs_user_client_request
    ON ai_jobs (user_id, client_request_id) WHERE client_request_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_ai_jobs_user_status ON ai_jobs (user_id, status);
CREATE INDEX IF NOT EXISTS idx_ai_jobs_created ON ai_jobs (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_ai_jobs_reservation_tx ON ai_jobs (reservation_transaction_id) WHERE reservation_transaction_id IS NOT NULL;

ALTER TABLE image_generations ADD COLUMN IF NOT EXISTS reservation_transaction_id UUID;
ALTER TABLE video_generations ADD COLUMN IF NOT EXISTS reservation_transaction_id UUID;
ALTER TABLE audio_generations ADD COLUMN IF NOT EXISTS reservation_transaction_id UUID;
ALTER TABLE songs ADD COLUMN IF NOT EXISTS reservation_transaction_id UUID;

COMMIT;
