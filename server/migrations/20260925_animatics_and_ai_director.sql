-- ─────────────────────────────────────────────────────────────────────────────
-- Migration: 20260925_animatics_and_ai_director.sql
-- Description: Tables for Animatic Timelines/Clips, AI Director Autonomous Jobs,
--              and Tracked Continuity Violations for Storyboard Studio v1.
-- ─────────────────────────────────────────────────────────────────────────────

-- 1. Animatics Table
CREATE TABLE IF NOT EXISTS animatics (
    id VARCHAR(100) PRIMARY KEY,
    project_id VARCHAR(100) NOT NULL REFERENCES storyboards(id) ON DELETE CASCADE,
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL DEFAULT 'Main Animatic',
    fps NUMERIC(4, 2) DEFAULT 24.0,
    total_duration NUMERIC(8, 2) DEFAULT 0,
    status VARCHAR(50) DEFAULT 'draft', -- draft, rendering, completed, failed
    video_url TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_animatics_project_id ON animatics(project_id);

-- 2. Animatic Clips Table
CREATE TABLE IF NOT EXISTS animatic_clips (
    id VARCHAR(100) PRIMARY KEY,
    animatic_id VARCHAR(100) NOT NULL REFERENCES animatics(id) ON DELETE CASCADE,
    shot_id VARCHAR(100) REFERENCES shots(id) ON DELETE SET NULL,
    order_index INTEGER NOT NULL DEFAULT 0,
    duration NUMERIC(6, 2) DEFAULT 3.0,
    media_url TEXT,
    transition VARCHAR(50) DEFAULT 'cut',
    audio_url TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_animatic_clips_animatic_id ON animatic_clips(animatic_id);

-- 3. AI Director Jobs Table (Autonomous Agent Workflow)
CREATE TABLE IF NOT EXISTS ai_director_jobs (
    id VARCHAR(100) PRIMARY KEY,
    project_id VARCHAR(100) NOT NULL REFERENCES storyboards(id) ON DELETE CASCADE,
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    instruction TEXT NOT NULL,
    mode VARCHAR(50) DEFAULT 'full_storyboard', -- 'full_storyboard', 'cinematography_pass', 'script_polishing'
    status VARCHAR(50) DEFAULT 'QUEUED', -- QUEUED, RUNNING, PAUSED, COMPLETED, FAILED, CANCELLED
    progress INTEGER DEFAULT 0,
    current_step VARCHAR(100) DEFAULT 'initialization',
    steps JSONB DEFAULT '[]'::jsonb,
    result JSONB DEFAULT '{}'::jsonb,
    error TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_ai_director_jobs_project_id ON ai_director_jobs(project_id);
CREATE INDEX IF NOT EXISTS idx_ai_director_jobs_status ON ai_director_jobs(status);

ALTER TABLE ai_director_jobs ADD COLUMN IF NOT EXISTS instruction TEXT;
ALTER TABLE ai_director_jobs ADD COLUMN IF NOT EXISTS mode VARCHAR(50) DEFAULT 'full_storyboard';
ALTER TABLE ai_director_jobs ADD COLUMN IF NOT EXISTS current_step VARCHAR(100) DEFAULT 'initialization';
ALTER TABLE ai_director_jobs ADD COLUMN IF NOT EXISTS steps JSONB DEFAULT '[]'::jsonb;
ALTER TABLE ai_director_jobs ADD COLUMN IF NOT EXISTS result JSONB DEFAULT '{}'::jsonb;
ALTER TABLE ai_director_jobs ADD COLUMN IF NOT EXISTS error TEXT;

-- 4. Continuity Violations Tracking Table
CREATE TABLE IF NOT EXISTS continuity_violations (
    id VARCHAR(100) PRIMARY KEY,
    project_id VARCHAR(100) NOT NULL REFERENCES storyboards(id) ON DELETE CASCADE,
    scene_id VARCHAR(100) REFERENCES scenes(id) ON DELETE CASCADE,
    shot_id VARCHAR(100) REFERENCES shots(id) ON DELETE CASCADE,
    type VARCHAR(50) NOT NULL, -- 'character_costume', 'lighting_shift', 'prop_mismatch', 'weather_mismatch'
    message TEXT NOT NULL,
    severity VARCHAR(30) DEFAULT 'warning', -- 'info', 'warning', 'critical'
    is_resolved BOOLEAN DEFAULT FALSE,
    resolution_note TEXT,
    resolved_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_continuity_violations_proj ON continuity_violations(project_id);
CREATE INDEX IF NOT EXISTS idx_continuity_violations_resolved ON continuity_violations(is_resolved);

-- 5. Updated_at Triggers
DROP TRIGGER IF EXISTS update_animatics_updated_at ON animatics;
CREATE TRIGGER update_animatics_updated_at
    BEFORE UPDATE ON animatics
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_ai_director_jobs_updated_at ON ai_director_jobs;
CREATE TRIGGER update_ai_director_jobs_updated_at
    BEFORE UPDATE ON ai_director_jobs
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();
