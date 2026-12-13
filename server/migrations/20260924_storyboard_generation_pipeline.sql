-- Migration: Storyboard Studio Multi-Provider AI Generation Pipeline
-- Adds voice_id to characters, expands generation_jobs with storyboard tracking & idempotency

-- 1. Characters Voice Consistency
ALTER TABLE storyboard_characters ADD COLUMN IF NOT EXISTS voice_id VARCHAR(64);
ALTER TABLE storyboard_characters ADD COLUMN IF NOT EXISTS voice_timbre VARCHAR(64) DEFAULT 'neutral';

-- 2. Expand generation_jobs with Storyboard & Provider Tracking
ALTER TABLE generation_jobs ADD COLUMN IF NOT EXISTS storyboard_id VARCHAR(64);
ALTER TABLE generation_jobs ADD COLUMN IF NOT EXISTS scene_id VARCHAR(64);
ALTER TABLE generation_jobs ADD COLUMN IF NOT EXISTS shot_id VARCHAR(64);
ALTER TABLE generation_jobs ADD COLUMN IF NOT EXISTS asset_id VARCHAR(64);
ALTER TABLE generation_jobs ADD COLUMN IF NOT EXISTS project_id VARCHAR(64);
ALTER TABLE generation_jobs ADD COLUMN IF NOT EXISTS provider VARCHAR(64);
ALTER TABLE generation_jobs ADD COLUMN IF NOT EXISTS model VARCHAR(64);
ALTER TABLE generation_jobs ADD COLUMN IF NOT EXISTS provider_job_id VARCHAR(128);
ALTER TABLE generation_jobs ADD COLUMN IF NOT EXISTS idempotency_key VARCHAR(128);
ALTER TABLE generation_jobs ADD COLUMN IF NOT EXISTS request_payload JSONB DEFAULT '{}'::jsonb;
ALTER TABLE generation_jobs ADD COLUMN IF NOT EXISTS response_metadata JSONB DEFAULT '{}'::jsonb;
ALTER TABLE generation_jobs ADD COLUMN IF NOT EXISTS credits_reserved INTEGER DEFAULT 0;
ALTER TABLE generation_jobs ADD COLUMN IF NOT EXISTS credits_used INTEGER DEFAULT 0;
ALTER TABLE generation_jobs ADD COLUMN IF NOT EXISTS error_code VARCHAR(64);
ALTER TABLE generation_jobs ADD COLUMN IF NOT EXISTS created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW();
ALTER TABLE generation_jobs ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW();

-- Create Unique constraint on idempotency_key if not exists
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'idx_gen_jobs_idempotency_key'
    ) THEN
        ALTER TABLE generation_jobs ADD CONSTRAINT idx_gen_jobs_idempotency_key UNIQUE (idempotency_key);
    END IF;
EXCEPTION
    WHEN duplicate_table THEN NULL;
    WHEN others THEN NULL;
END $$;

-- Indexes for rapid lookup
CREATE INDEX IF NOT EXISTS idx_gen_jobs_storyboard_id ON generation_jobs(storyboard_id);
CREATE INDEX IF NOT EXISTS idx_gen_jobs_shot_id ON generation_jobs(shot_id);
CREATE INDEX IF NOT EXISTS idx_gen_jobs_status ON generation_jobs(status);
