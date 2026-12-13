-- ─────────────────────────────────────────────────────────────────────────────
-- Migration: 20260918_flow_storyboard_creative_os.sql
-- Description: Core schema for Sceneity Flow Studio (Visual DAG Workflow Engine),
--              Flow Versions, Flow Execution Runs & Node States, Flow Templates,
--              Asset Lineage & Relations, and Storyboard Scene/Shot Hierarchy.
-- ─────────────────────────────────────────────────────────────────────────────

-- 1. Flows (Visual AI Workflow Canvas)
CREATE TABLE IF NOT EXISTS flows (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL DEFAULT 'Untitled Flow',
    description TEXT,
    category VARCHAR(50) DEFAULT 'general',
    nodes JSONB NOT NULL DEFAULT '[]'::jsonb,
    edges JSONB NOT NULL DEFAULT '[]'::jsonb,
    viewport JSONB NOT NULL DEFAULT '{"x": 0, "y": 0, "zoom": 1}'::jsonb,
    variables JSONB DEFAULT '{}'::jsonb,
    current_version INT NOT NULL DEFAULT 1,
    is_template BOOLEAN DEFAULT false,
    is_public BOOLEAN DEFAULT false,
    thumbnail_url TEXT,
    metadata JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_flows_user_id ON flows(user_id);
CREATE INDEX IF NOT EXISTS idx_flows_category ON flows(category);
CREATE INDEX IF NOT EXISTS idx_flows_is_template ON flows(is_template);
CREATE INDEX IF NOT EXISTS idx_flows_created_at ON flows(created_at DESC);

DROP TRIGGER IF EXISTS update_flows_updated_at ON flows;
CREATE TRIGGER update_flows_updated_at
    BEFORE UPDATE ON flows
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- 2. Flow Versions (Immutable Snapshots for Reproducibility)
CREATE TABLE IF NOT EXISTS flow_versions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    flow_id UUID NOT NULL REFERENCES flows(id) ON DELETE CASCADE,
    version INT NOT NULL,
    nodes JSONB NOT NULL DEFAULT '[]'::jsonb,
    edges JSONB NOT NULL DEFAULT '[]'::jsonb,
    viewport JSONB NOT NULL DEFAULT '{"x": 0, "y": 0, "zoom": 1}'::jsonb,
    variables JSONB DEFAULT '{}'::jsonb,
    change_summary TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(flow_id, version)
);

CREATE INDEX IF NOT EXISTS idx_flow_versions_flow_id ON flow_versions(flow_id);

-- 3. Flow Runs (Execution Lifecycle)
-- Status: DRAFT, QUEUED, RUNNING, PAUSED, CANCELLING, CANCELLED, COMPLETED, FAILED, PARTIAL
CREATE TABLE IF NOT EXISTS flow_runs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    flow_id UUID REFERENCES flows(id) ON DELETE SET NULL,
    flow_version_id UUID REFERENCES flow_versions(id) ON DELETE SET NULL,
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    status VARCHAR(30) NOT NULL DEFAULT 'QUEUED',
    total_credits INT NOT NULL DEFAULT 0,
    credits_reserved INT NOT NULL DEFAULT 0,
    credits_settled INT NOT NULL DEFAULT 0,
    node_states JSONB NOT NULL DEFAULT '{}'::jsonb,
    execution_order JSONB DEFAULT '[]'::jsonb,
    variables_override JSONB DEFAULT '{}'::jsonb,
    error TEXT,
    started_at TIMESTAMP WITH TIME ZONE,
    completed_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_flow_runs_flow_id ON flow_runs(flow_id);
CREATE INDEX IF NOT EXISTS idx_flow_runs_user_id ON flow_runs(user_id);
CREATE INDEX IF NOT EXISTS idx_flow_runs_status ON flow_runs(status);
CREATE INDEX IF NOT EXISTS idx_flow_runs_created_at ON flow_runs(created_at DESC);

-- 4. Flow Node Runs (Granular Node Execution & Caching)
-- Status: IDLE, WAITING, QUEUED, RUNNING, RETRYING, COMPLETED, SKIPPED, CANCELLED, FAILED
CREATE TABLE IF NOT EXISTS flow_node_runs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    flow_run_id UUID NOT NULL REFERENCES flow_runs(id) ON DELETE CASCADE,
    node_id VARCHAR(100) NOT NULL,
    node_type VARCHAR(100) NOT NULL,
    status VARCHAR(30) NOT NULL DEFAULT 'QUEUED',
    execution_hash VARCHAR(128),
    inputs JSONB DEFAULT '{}'::jsonb,
    outputs JSONB DEFAULT '{}'::jsonb,
    config JSONB DEFAULT '{}'::jsonb,
    credits_used INT DEFAULT 0,
    error TEXT,
    is_cached BOOLEAN DEFAULT false,
    started_at TIMESTAMP WITH TIME ZONE,
    completed_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_flow_node_runs_run_id ON flow_node_runs(flow_run_id);
CREATE INDEX IF NOT EXISTS idx_flow_node_runs_hash ON flow_node_runs(execution_hash);
CREATE INDEX IF NOT EXISTS idx_flow_node_runs_status ON flow_node_runs(status);

-- 5. Flow Templates (Curated Starter Blueprints)
CREATE TABLE IF NOT EXISTS flow_templates (
    id VARCHAR(100) PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    category VARCHAR(50) NOT NULL DEFAULT 'general',
    difficulty VARCHAR(30) DEFAULT 'beginner', -- beginner, intermediate, advanced
    estimated_credits INT DEFAULT 15,
    supported_models JSONB DEFAULT '[]'::jsonb,
    nodes JSONB NOT NULL DEFAULT '[]'::jsonb,
    edges JSONB NOT NULL DEFAULT '[]'::jsonb,
    variables JSONB DEFAULT '{}'::jsonb,
    thumbnail_url TEXT,
    is_featured BOOLEAN DEFAULT false,
    use_count INT DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_flow_templates_category ON flow_templates(category);
CREATE INDEX IF NOT EXISTS idx_flow_templates_is_featured ON flow_templates(is_featured);

-- 6. Asset Relations & Lineage Tracking
CREATE TABLE IF NOT EXISTS asset_relations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    asset_id UUID NOT NULL REFERENCES media_assets(id) ON DELETE CASCADE,
    parent_asset_id UUID REFERENCES media_assets(id) ON DELETE SET NULL,
    relation_type VARCHAR(50) NOT NULL DEFAULT 'derived', -- 'derived', 'source', 'upscaled', 'inpainted', 'audio_voiceover'
    flow_run_id UUID REFERENCES flow_runs(id) ON DELETE SET NULL,
    source_node_id VARCHAR(100),
    metadata JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_asset_relations_asset_id ON asset_relations(asset_id);
CREATE INDEX IF NOT EXISTS idx_asset_relations_parent_id ON asset_relations(parent_asset_id);
CREATE INDEX IF NOT EXISTS idx_asset_relations_flow_run_id ON asset_relations(flow_run_id);

-- 7. Storyboard Shots (Extending Storyboards & Scenes)
CREATE TABLE IF NOT EXISTS shots (
    id VARCHAR(100) PRIMARY KEY,
    scene_id VARCHAR(100) NOT NULL REFERENCES scenes(id) ON DELETE CASCADE,
    shot_number INT NOT NULL,
    title VARCHAR(255),
    camera_angle VARCHAR(50) DEFAULT 'eye_level',
    movement VARCHAR(50) DEFAULT 'static',
    duration NUMERIC(6, 2) DEFAULT 3.0,
    visual_prompt TEXT,
    voiceover_text TEXT,
    sfx_text TEXT,
    character_ids JSONB DEFAULT '[]'::jsonb,
    location_id VARCHAR(100),
    props JSONB DEFAULT '[]'::jsonb,
    style_preset VARCHAR(50) DEFAULT 'cinematic',
    is_locked JSONB DEFAULT '{"character": false, "location": false, "style": false}'::jsonb,
    image_asset_id UUID,
    video_asset_id UUID,
    status VARCHAR(30) DEFAULT 'pending',
    metadata JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_shots_scene_id ON shots(scene_id);
CREATE INDEX IF NOT EXISTS idx_shots_shot_number ON shots(shot_number);

-- 8. Shot Generations (History & Variations)
CREATE TABLE IF NOT EXISTS shot_generations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    shot_id VARCHAR(100) NOT NULL REFERENCES shots(id) ON DELETE CASCADE,
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    type VARCHAR(30) NOT NULL, -- 'image', 'video', 'voiceover'
    prompt TEXT,
    result_url TEXT,
    credits_used INT DEFAULT 0,
    status VARCHAR(30) DEFAULT 'completed',
    metadata JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_shot_generations_shot_id ON shot_generations(shot_id);
CREATE INDEX IF NOT EXISTS idx_shot_generations_user_id ON shot_generations(user_id);
