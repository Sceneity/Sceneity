-- ─────────────────────────────────────────────────────────────────────────────
-- Migration: 20260916_dynamic_provider_and_creative_studio.sql
-- Description: Core schema for dynamic AI model registry, provider health,
--              generations, unified asset storage, non-destructive versioning,
--              cinematic video timeline, and multi-track audio projects.
-- ─────────────────────────────────────────────────────────────────────────────

-- 1. Provider Models Registry
CREATE TABLE IF NOT EXISTS provider_models (
    id VARCHAR(100) PRIMARY KEY,
    provider VARCHAR(50) NOT NULL,
    modality VARCHAR(30) NOT NULL, -- 'chat', 'image', 'video', 'voice', 'music', 'threeD'
    name VARCHAR(150) NOT NULL,
    capability VARCHAR(50) NOT NULL, -- 'basic', 'standard', 'pro', 'advanced', 'premium', 'cinematic'
    quality INT NOT NULL DEFAULT 3, -- 1 to 5
    cost_factor NUMERIC(6, 3) NOT NULL DEFAULT 1.0,
    latency_ms INT DEFAULT 1500,
    status VARCHAR(30) DEFAULT 'active', -- 'active', 'deprecated', 'disabled'
    context_window INT,
    max_duration INT,
    max_resolution VARCHAR(30),
    supported_tasks TEXT[] DEFAULT ARRAY[]::TEXT[],
    fallback_models TEXT[] DEFAULT ARRAY[]::TEXT[],
    is_active BOOLEAN DEFAULT true,
    metadata JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_provider_models_modality ON provider_models(modality);
CREATE INDEX IF NOT EXISTS idx_provider_models_capability ON provider_models(capability);
CREATE INDEX IF NOT EXISTS idx_provider_models_is_active ON provider_models(is_active);

-- 2. Provider Health & Circuit Breaker Tracking
CREATE TABLE IF NOT EXISTS provider_health (
    id SERIAL PRIMARY KEY,
    provider VARCHAR(50) UNIQUE NOT NULL,
    status VARCHAR(30) DEFAULT 'healthy', -- 'healthy', 'degraded', 'unhealthy'
    latency_ms INT DEFAULT 0,
    error_rate NUMERIC(5, 4) DEFAULT 0.0000,
    success_count BIGINT DEFAULT 0,
    error_count BIGINT DEFAULT 0,
    consecutive_failures INT DEFAULT 0,
    last_checked_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    last_error TEXT,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_provider_health_provider ON provider_health(provider);
CREATE INDEX IF NOT EXISTS idx_provider_health_status ON provider_health(status);

-- 3. Granular Provider Usage Tracking
CREATE TABLE IF NOT EXISTS provider_usage (
    id SERIAL PRIMARY KEY,
    user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    provider VARCHAR(50) NOT NULL,
    model VARCHAR(100) NOT NULL,
    modality VARCHAR(30) NOT NULL,
    task VARCHAR(50) NOT NULL,
    prompt_tokens INT DEFAULT 0,
    completion_tokens INT DEFAULT 0,
    duration_sec NUMERIC(8, 2) DEFAULT 0,
    cost_credits INT DEFAULT 0,
    provider_cost_usd NUMERIC(10, 6) DEFAULT 0,
    status VARCHAR(30) DEFAULT 'success',
    error_message TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_provider_usage_user ON provider_usage(user_id);
CREATE INDEX IF NOT EXISTS idx_provider_usage_provider_model ON provider_usage(provider, model);
CREATE INDEX IF NOT EXISTS idx_provider_usage_created_at ON provider_usage(created_at);

-- 4. Unified Asset Management
CREATE TABLE IF NOT EXISTS assets (
    id VARCHAR(100) PRIMARY KEY,
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    project_id VARCHAR(100),
    type VARCHAR(30) NOT NULL, -- 'image', 'video', 'audio', 'voice', 'music', 'threeD', 'subtitle'
    source VARCHAR(50) DEFAULT 'upload', -- 'generation', 'upload', 'editor', 'system'
    model VARCHAR(100),
    url TEXT NOT NULL,
    thumbnail_url TEXT,
    storage_key TEXT,
    mime_type VARCHAR(100),
    file_size BIGINT DEFAULT 0,
    duration NUMERIC(8, 2),
    width INT,
    height INT,
    metadata JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_assets_user_type ON assets(user_id, type);
CREATE INDEX IF NOT EXISTS idx_assets_project ON assets(project_id);
CREATE INDEX IF NOT EXISTS idx_assets_created_at ON assets(created_at);

-- 5. Non-Destructive Asset Versions
CREATE TABLE IF NOT EXISTS asset_versions (
    id VARCHAR(100) PRIMARY KEY,
    asset_id VARCHAR(100) REFERENCES assets(id) ON DELETE CASCADE,
    version_num INT NOT NULL DEFAULT 1,
    parent_version_id VARCHAR(100),
    type VARCHAR(50) NOT NULL, -- 'original', 'inpaint', 'outpaint', 'upscale', 'remove_bg', 'variation', 'relight', 'director_edit'
    prompt TEXT,
    mask_url TEXT,
    operation VARCHAR(50),
    parameters JSONB DEFAULT '{}'::jsonb,
    url TEXT NOT NULL,
    thumbnail_url TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_asset_versions_asset ON asset_versions(asset_id);
CREATE INDEX IF NOT EXISTS idx_asset_versions_parent ON asset_versions(parent_version_id);

-- 6. Central Generation History
CREATE TABLE IF NOT EXISTS generations (
    id VARCHAR(100) PRIMARY KEY,
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    project_id VARCHAR(100),
    type VARCHAR(30) NOT NULL, -- 'chat', 'image', 'video', 'voice', 'music', 'threeD'
    task VARCHAR(50) NOT NULL,
    provider VARCHAR(50) NOT NULL,
    model VARCHAR(100) NOT NULL,
    mode VARCHAR(20) DEFAULT 'auto', -- 'auto', 'manual'
    status VARCHAR(30) DEFAULT 'pending', -- 'pending', 'processing', 'completed', 'failed', 'cancelled'
    prompt TEXT,
    input_asset_id VARCHAR(100) REFERENCES assets(id) ON DELETE SET NULL,
    output_asset_id VARCHAR(100) REFERENCES assets(id) ON DELETE SET NULL,
    credits_reserved INT DEFAULT 0,
    credits_used INT DEFAULT 0,
    provider_cost NUMERIC(10, 4) DEFAULT 0,
    latency_ms INT DEFAULT 0,
    error_message TEXT,
    metadata JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    completed_at TIMESTAMP WITH TIME ZONE
);

CREATE INDEX IF NOT EXISTS idx_generations_user_type ON generations(user_id, type);
CREATE INDEX IF NOT EXISTS idx_generations_status ON generations(status);
CREATE INDEX IF NOT EXISTS idx_generations_created_at ON generations(created_at);

-- 7. Generation Background Jobs
CREATE TABLE IF NOT EXISTS generation_jobs (
    id VARCHAR(100) PRIMARY KEY,
    generation_id VARCHAR(100) REFERENCES generations(id) ON DELETE CASCADE,
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    type VARCHAR(50) NOT NULL,
    status VARCHAR(30) DEFAULT 'queued', -- 'queued', 'running', 'completed', 'failed'
    priority INT DEFAULT 0,
    attempts INT DEFAULT 0,
    max_attempts INT DEFAULT 3,
    payload JSONB DEFAULT '{}'::jsonb,
    result JSONB DEFAULT '{}'::jsonb,
    error TEXT,
    scheduled_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    started_at TIMESTAMP WITH TIME ZONE,
    completed_at TIMESTAMP WITH TIME ZONE
);

CREATE INDEX IF NOT EXISTS idx_generation_jobs_status_priority ON generation_jobs(status, priority DESC);

-- 8. Image Editor Operations History
CREATE TABLE IF NOT EXISTS image_edits (
    id VARCHAR(100) PRIMARY KEY,
    project_id VARCHAR(100),
    asset_id VARCHAR(100) REFERENCES assets(id) ON DELETE CASCADE,
    action VARCHAR(50) NOT NULL, -- 'generate', 'inpaint', 'outpaint', 'remove_bg', 'upscale', etc.
    parameters JSONB DEFAULT '{}'::jsonb,
    input_version_id VARCHAR(100) REFERENCES asset_versions(id) ON DELETE SET NULL,
    output_version_id VARCHAR(100) REFERENCES asset_versions(id) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 9. Cinematic Video Multi-Track Projects
CREATE TABLE IF NOT EXISTS video_projects (
    id VARCHAR(100) PRIMARY KEY,
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    title VARCHAR(255) DEFAULT 'Untitled Project',
    width INT DEFAULT 1920,
    height INT DEFAULT 1080,
    fps INT DEFAULT 30,
    duration NUMERIC(8, 2) DEFAULT 0,
    metadata JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS video_tracks (
    id VARCHAR(100) PRIMARY KEY,
    project_id UUID REFERENCES video_projects(id) ON DELETE CASCADE,
    type VARCHAR(30) NOT NULL, -- 'video', 'audio', 'voice', 'music', 'sfx', 'text', 'overlay'
    name VARCHAR(100),
    track_order INT DEFAULT 0,
    muted BOOLEAN DEFAULT false,
    locked BOOLEAN DEFAULT false,
    volume NUMERIC(4, 2) DEFAULT 1.0,
    metadata JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS video_clips (
    id VARCHAR(100) PRIMARY KEY,
    track_id VARCHAR(100) REFERENCES video_tracks(id) ON DELETE CASCADE,
    asset_id VARCHAR(100) REFERENCES assets(id) ON DELETE SET NULL,
    start_time NUMERIC(8, 2) NOT NULL DEFAULT 0,
    end_time NUMERIC(8, 2) NOT NULL DEFAULT 0,
    trim_in NUMERIC(8, 2) DEFAULT 0,
    trim_out NUMERIC(8, 2) DEFAULT 0,
    speed NUMERIC(4, 2) DEFAULT 1.0,
    volume NUMERIC(4, 2) DEFAULT 1.0,
    transitions JSONB DEFAULT '{}'::jsonb,
    effects JSONB DEFAULT '[]'::jsonb,
    metadata JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 10. Multi-Track Audio Projects
CREATE TABLE IF NOT EXISTS audio_tracks (
    id VARCHAR(100) PRIMARY KEY,
    project_id VARCHAR(100) NOT NULL,
    name VARCHAR(100) NOT NULL,
    type VARCHAR(30) DEFAULT 'audio', -- 'voice', 'music', 'sfx', 'ambience'
    volume NUMERIC(4, 2) DEFAULT 1.0,
    pan NUMERIC(4, 2) DEFAULT 0.0,
    muted BOOLEAN DEFAULT false,
    solo BOOLEAN DEFAULT false,
    clips JSONB DEFAULT '[]'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 11. Storyboards and Scenes (AI Director)
CREATE TABLE IF NOT EXISTS storyboards (
    id VARCHAR(100) PRIMARY KEY,
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    project_id VARCHAR(100),
    title VARCHAR(255) DEFAULT 'Untitled Storyboard',
    prompt TEXT,
    style VARCHAR(50) DEFAULT 'cinematic',
    aspect_ratio VARCHAR(20) DEFAULT '16:9',
    metadata JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS scenes (
    id VARCHAR(100) PRIMARY KEY,
    storyboard_id VARCHAR(100) REFERENCES storyboards(id) ON DELETE CASCADE,
    scene_number INT NOT NULL,
    duration NUMERIC(6, 2) DEFAULT 5.0,
    description TEXT,
    visual_prompt TEXT,
    voiceover_text TEXT,
    music_mood VARCHAR(100),
    sfx_description TEXT,
    metadata JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS scene_assets (
    id VARCHAR(100) PRIMARY KEY,
    scene_id VARCHAR(100) REFERENCES scenes(id) ON DELETE CASCADE,
    asset_id VARCHAR(100) REFERENCES assets(id) ON DELETE CASCADE,
    role VARCHAR(50) NOT NULL, -- 'keyframe', 'video_clip', 'voiceover', 'background_music', 'sound_effect'
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 12. Renders and Render Jobs
CREATE TABLE IF NOT EXISTS renders (
    id VARCHAR(100) PRIMARY KEY,
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    project_id VARCHAR(100),
    type VARCHAR(30) NOT NULL, -- 'video_export', 'audio_mix', 'composite'
    resolution VARCHAR(20) DEFAULT '1080p',
    status VARCHAR(30) DEFAULT 'pending',
    output_url TEXT,
    file_size BIGINT,
    duration NUMERIC(8, 2),
    metadata JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    completed_at TIMESTAMP WITH TIME ZONE
);

CREATE TABLE IF NOT EXISTS render_jobs (
    id VARCHAR(100) PRIMARY KEY,
    render_id VARCHAR(100) REFERENCES renders(id) ON DELETE CASCADE,
    status VARCHAR(30) DEFAULT 'queued',
    progress INT DEFAULT 0,
    worker_id VARCHAR(100),
    logs TEXT,
    started_at TIMESTAMP WITH TIME ZONE,
    completed_at TIMESTAMP WITH TIME ZONE
);

-- 13. Seed Initial Provider Models
INSERT INTO provider_models (id, provider, modality, name, capability, quality, cost_factor, latency_ms, supported_tasks, fallback_models)
VALUES
    -- Text Models
    ('deepseek-v4-flash', 'deepseek', 'chat', 'DeepSeek V4 Flash', 'basic', 3, 0.8, 400, ARRAY['chat', 'summarize'], ARRAY['gemini-flash-lite']),
    ('gemini-flash-lite', 'gemini', 'chat', 'Gemini Flash Lite', 'basic', 3, 0.9, 450, ARRAY['chat', 'summarize'], ARRAY['deepseek-v4-flash']),
    ('gemini-2.5-flash', 'gemini', 'chat', 'Gemini 2.5 Flash', 'standard', 4, 1.0, 550, ARRAY['chat', 'coding', 'analysis'], ARRAY['gpt-4o-mini']),
    ('gpt-4o-mini', 'openai', 'chat', 'GPT-4o Mini', 'standard', 4, 1.0, 600, ARRAY['chat', 'coding'], ARRAY['gemini-2.5-flash']),
    ('claude-sonnet', 'anthropic', 'chat', 'Claude 3.5 Sonnet', 'pro', 5, 2.0, 900, ARRAY['chat', 'coding', 'reasoning'], ARRAY['gemini-pro', 'gpt-4o']),
    ('gemini-pro', 'gemini', 'chat', 'Gemini Pro', 'pro', 5, 1.8, 850, ARRAY['chat', 'reasoning', 'long_context'], ARRAY['claude-sonnet']),
    ('gpt-5.5', 'openai', 'chat', 'GPT-5.5', 'premium', 5, 2.5, 1000, ARRAY['chat', 'reasoning', 'coding'], ARRAY['claude-sonnet']),
    
    -- Image Models
    ('flux-schnell', 'fal', 'image', 'FLUX Schnell', 'standard', 3, 1.0, 1800, ARRAY['text-to-image'], ARRAY['sdxl']),
    ('flux-dev', 'flux', 'image', 'FLUX Dev', 'standard', 4, 1.5, 3500, ARRAY['text-to-image'], ARRAY['flux-schnell', 'sdxl']),
    ('flux-pro', 'fal', 'image', 'FLUX Pro', 'pro', 5, 2.5, 4500, ARRAY['text-to-image', 'inpaint'], ARRAY['flux-dev']),
    ('flux-2-pro', 'fal', 'image', 'FLUX 2 Pro', 'pro', 5, 2.8, 4000, ARRAY['text-to-image', 'inpaint', 'outpaint'], ARRAY['flux-pro']),
    ('gpt-image', 'openai', 'image', 'GPT Image / DALL-E 3', 'premium', 5, 3.0, 6000, ARRAY['text-to-image'], ARRAY['flux-pro']),
    ('sdxl', 'stability', 'image', 'Stable Diffusion XL', 'standard', 3, 1.0, 2200, ARRAY['text-to-image', 'inpaint', 'outpaint', 'upscale'], ARRAY['flux-schnell']),
    ('ideogram', 'ideogram', 'image', 'Ideogram v2', 'pro', 4, 2.0, 5000, ARRAY['text-to-image', 'typography'], ARRAY['flux-pro']),
    
    -- Video Models
    ('minimax', 'minimax', 'video', 'MiniMax Video-01', 'trial', 3, 1.0, 25000, ARRAY['text-to-video', 'image-to-video'], ARRAY['wan-2.1']),
    ('wan-2.1', 'wan', 'video', 'Wan 2.1', 'standard', 4, 1.5, 20000, ARRAY['text-to-video', 'image-to-video'], ARRAY['minimax']),
    ('kling-standard', 'kling', 'video', 'Kling Standard', 'pro', 4, 2.0, 30000, ARRAY['text-to-video', 'image-to-video'], ARRAY['wan-2.1']),
    ('kling-pro', 'kling', 'video', 'Kling Pro', 'pro', 5, 3.0, 45000, ARRAY['text-to-video', 'image-to-video'], ARRAY['kling-standard']),
    ('veo', 'googleveo', 'video', 'Google Veo', 'cinematic', 5, 4.0, 50000, ARRAY['text-to-video', 'image-to-video'], ARRAY['kling-pro']),
    ('runway-gen3', 'runway', 'video', 'Runway Gen-3', 'cinematic', 5, 4.0, 40000, ARRAY['text-to-video', 'image-to-video'], ARRAY['kling-pro']),

    -- Audio Models
    ('tts-basic', 'system', 'voice', 'Standard TTS', 'basic', 2, 0.5, 500, ARRAY['text-to-speech'], ARRAY[]::TEXT[]),
    ('elevenlabs', 'elevenlabs', 'voice', 'ElevenLabs Multilingual v2', 'hd', 5, 2.0, 1200, ARRAY['text-to-speech', 'voice-clone'], ARRAY['tts-basic']),
    ('suno', 'suno', 'music', 'Suno v3.5', 'premium', 5, 3.0, 15000, ARRAY['music-generation'], ARRAY[]::TEXT[]),
    ('freesound', 'freesound', 'audio', 'Freesound Library', 'standard', 3, 0.5, 300, ARRAY['sound-effects'], ARRAY[]::TEXT[]),

    -- 3D Models
    ('meshy', 'meshy', 'threeD', 'Meshy 3D', 'standard', 4, 2.0, 25000, ARRAY['text-to-3d', 'image-to-3d'], ARRAY[]::TEXT[])
ON CONFLICT (id) DO NOTHING;

-- 14. Seed Provider Health Records
INSERT INTO provider_health (provider, status, latency_ms, error_rate)
VALUES
    ('deepseek', 'healthy', 400, 0.00),
    ('gemini', 'healthy', 500, 0.00),
    ('openai', 'healthy', 600, 0.00),
    ('anthropic', 'healthy', 800, 0.00),
    ('fal', 'healthy', 1800, 0.00),
    ('flux', 'healthy', 3500, 0.00),
    ('stability', 'healthy', 2200, 0.00),
    ('ideogram', 'healthy', 4000, 0.00),
    ('minimax', 'healthy', 20000, 0.00),
    ('wan', 'healthy', 18000, 0.00),
    ('kling', 'healthy', 25000, 0.00),
    ('googleveo', 'healthy', 35000, 0.00),
    ('runway', 'healthy', 30000, 0.00),
    ('elevenlabs', 'healthy', 1200, 0.00),
    ('suno', 'healthy', 12000, 0.00),
    ('freesound', 'healthy', 300, 0.00),
    ('meshy', 'healthy', 20000, 0.00)
ON CONFLICT (provider) DO NOTHING;
