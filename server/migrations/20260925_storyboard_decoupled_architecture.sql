-- ─────────────────────────────────────────────────────────────────────────────
-- Migration: 20260925_storyboard_decoupled_architecture.sql
-- Description: Decoupled Domain Architecture Schema:
--              1. Junction tables: shot_characters, shot_props, shot_assets
--              2. Generation tracking: generation_outputs
--              3. Continuity tracking: continuity_issues
--              4. Media asset enhancements
-- ─────────────────────────────────────────────────────────────────────────────

-- 1. Junction Tables
CREATE TABLE IF NOT EXISTS shot_characters (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    shot_id VARCHAR(100) NOT NULL REFERENCES shots(id) ON DELETE CASCADE,
    character_id VARCHAR(100) NOT NULL REFERENCES storyboard_characters(id) ON DELETE CASCADE,
    role VARCHAR(100) DEFAULT 'Subject',
    screen_position VARCHAR(50) DEFAULT 'center',
    continuity_locked BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(shot_id, character_id)
);
CREATE INDEX IF NOT EXISTS idx_shot_characters_shot_id ON shot_characters(shot_id);
CREATE INDEX IF NOT EXISTS idx_shot_characters_char_id ON shot_characters(character_id);

CREATE TABLE IF NOT EXISTS shot_props (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    shot_id VARCHAR(100) NOT NULL REFERENCES shots(id) ON DELETE CASCADE,
    prop_id VARCHAR(100) NOT NULL REFERENCES storyboard_props(id) ON DELETE CASCADE,
    importance VARCHAR(50) DEFAULT 'secondary',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(shot_id, prop_id)
);
CREATE INDEX IF NOT EXISTS idx_shot_props_shot_id ON shot_props(shot_id);
CREATE INDEX IF NOT EXISTS idx_shot_props_prop_id ON shot_props(prop_id);

CREATE TABLE IF NOT EXISTS shot_assets (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    shot_id VARCHAR(100) NOT NULL REFERENCES shots(id) ON DELETE CASCADE,
    asset_id UUID NOT NULL REFERENCES media_assets(id) ON DELETE CASCADE,
    role VARCHAR(50) NOT NULL DEFAULT 'storyboard_image',
    version INT DEFAULT 1,
    is_primary BOOLEAN DEFAULT false,
    metadata JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_shot_assets_shot_id ON shot_assets(shot_id);
CREATE INDEX IF NOT EXISTS idx_shot_assets_asset_id ON shot_assets(asset_id);
CREATE INDEX IF NOT EXISTS idx_shot_assets_role ON shot_assets(role);

-- 2. Media Asset Schema Extensions
ALTER TABLE media_assets ADD COLUMN IF NOT EXISTS project_id VARCHAR(100);
ALTER TABLE media_assets ADD COLUMN IF NOT EXISTS url TEXT;
UPDATE media_assets SET url = COALESCE(cdn_url, original_url) WHERE url IS NULL AND (cdn_url IS NOT NULL OR original_url IS NOT NULL);

-- 3. Generation Outputs Table
CREATE TABLE IF NOT EXISTS generation_outputs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    generation_job_id VARCHAR(128) NOT NULL,
    asset_id UUID REFERENCES media_assets(id) ON DELETE CASCADE,
    output_type VARCHAR(50) DEFAULT 'media',
    metadata JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_gen_outputs_job_id ON generation_outputs(generation_job_id);
CREATE INDEX IF NOT EXISTS idx_gen_outputs_asset_id ON generation_outputs(asset_id);

-- 4. Continuity Issues Table
CREATE TABLE IF NOT EXISTS continuity_issues (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    storyboard_id VARCHAR(100) NOT NULL REFERENCES storyboards(id) ON DELETE CASCADE,
    scene_id VARCHAR(100) REFERENCES scenes(id) ON DELETE CASCADE,
    shot_id VARCHAR(100) REFERENCES shots(id) ON DELETE CASCADE,
    type VARCHAR(100) NOT NULL,
    severity VARCHAR(50) NOT NULL DEFAULT 'medium',
    message TEXT NOT NULL,
    expected_value TEXT,
    actual_value TEXT,
    auto_fix_available BOOLEAN DEFAULT false,
    auto_fix_payload JSONB DEFAULT '{}'::jsonb,
    resolved BOOLEAN DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_continuity_issues_sb_id ON continuity_issues(storyboard_id);
CREATE INDEX IF NOT EXISTS idx_continuity_issues_shot_id ON continuity_issues(shot_id);
CREATE INDEX IF NOT EXISTS idx_continuity_issues_resolved ON continuity_issues(resolved);

-- 5. Story Engine & Script Studio Tables
CREATE TABLE IF NOT EXISTS storyboard_stories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    storyboard_id VARCHAR(100) UNIQUE NOT NULL REFERENCES storyboards(id) ON DELETE CASCADE,
    user_id UUID,
    premise TEXT,
    logline TEXT,
    synopsis TEXT,
    genre VARCHAR(100),
    tone VARCHAR(100),
    target_audience VARCHAR(100),
    themes JSONB DEFAULT '[]'::jsonb,
    characters_suggested JSONB DEFAULT '[]'::jsonb,
    act_structure JSONB DEFAULT '{}'::jsonb,
    outline TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_storyboard_stories_sb_id ON storyboard_stories(storyboard_id);

CREATE TABLE IF NOT EXISTS storyboard_script_blocks (
    id VARCHAR(100) PRIMARY KEY,
    storyboard_id VARCHAR(100) NOT NULL REFERENCES storyboards(id) ON DELETE CASCADE,
    user_id UUID,
    block_type VARCHAR(50) NOT NULL,
    content TEXT,
    order_index INT DEFAULT 0,
    metadata JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_storyboard_script_blocks_sb_id ON storyboard_script_blocks(storyboard_id);
CREATE INDEX IF NOT EXISTS idx_storyboard_script_blocks_order ON storyboard_script_blocks(storyboard_id, order_index);
