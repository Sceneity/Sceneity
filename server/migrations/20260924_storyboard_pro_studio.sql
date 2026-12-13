-- ─────────────────────────────────────────────────────────────────────────────
-- Migration: 20260924_storyboard_pro_studio.sql
-- Description: Professional Pre-Production Studio Schema:
--              1. Character Bibles (identity, physical traits, face refs, wardrobe, locks)
--              2. Location Bibles (INT/EXT, time, weather, architecture, refs)
--              3. Prop Bibles (objects, owners, materials, refs)
--              4. Unified Shot Model (shot type, focal length, lighting, dialogue, transitions, subtitles)
--              5. Storyboard Production Metadata (status, fps, target runtime, genre, mood)
-- ─────────────────────────────────────────────────────────────────────────────

-- 1. Character Bibles
CREATE TABLE IF NOT EXISTS storyboard_characters (
    id VARCHAR(100) PRIMARY KEY,
    storyboard_id VARCHAR(100) NOT NULL REFERENCES storyboards(id) ON DELETE CASCADE,
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    role VARCHAR(100) DEFAULT 'Protagonist',
    age VARCHAR(50),
    gender VARCHAR(50),
    description TEXT,
    personality TEXT,
    physical_attributes JSONB DEFAULT '{"hair": "", "eyes": "", "skin": "", "height": "", "build": "", "distinctive_features": ""}'::jsonb,
    face_references JSONB DEFAULT '[]'::jsonb,
    wardrobe JSONB DEFAULT '[]'::jsonb,
    consistency_locks JSONB DEFAULT '{"face": true, "wardrobe": true, "hair": true, "age": true}'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_storyboard_characters_sb_id ON storyboard_characters(storyboard_id);
CREATE INDEX IF NOT EXISTS idx_storyboard_characters_user_id ON storyboard_characters(user_id);

-- 2. Location Bibles
CREATE TABLE IF NOT EXISTS storyboard_locations (
    id VARCHAR(100) PRIMARY KEY,
    storyboard_id VARCHAR(100) NOT NULL REFERENCES storyboards(id) ON DELETE CASCADE,
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    type VARCHAR(50) DEFAULT 'INT', -- 'INT', 'EXT', 'INT/EXT'
    time_of_day VARCHAR(50) DEFAULT 'Day', -- 'Dawn', 'Day', 'Golden Hour', 'Sunset', 'Twilight', 'Night'
    weather VARCHAR(50) DEFAULT 'Clear', -- 'Clear', 'Rainy', 'Overcast', 'Stormy', 'Foggy', 'Snowy'
    description TEXT,
    environment_details JSONB DEFAULT '{"architecture": "", "lighting": "", "color_palette": "", "mood": ""}'::jsonb,
    reference_images JSONB DEFAULT '[]'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_storyboard_locations_sb_id ON storyboard_locations(storyboard_id);
CREATE INDEX IF NOT EXISTS idx_storyboard_locations_user_id ON storyboard_locations(user_id);

-- 3. Prop Bibles
CREATE TABLE IF NOT EXISTS storyboard_props (
    id VARCHAR(100) PRIMARY KEY,
    storyboard_id VARCHAR(100) NOT NULL REFERENCES storyboards(id) ON DELETE CASCADE,
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    character_owner VARCHAR(100),
    color VARCHAR(50),
    material VARCHAR(100),
    size VARCHAR(50),
    reference_images JSONB DEFAULT '[]'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_storyboard_props_sb_id ON storyboard_props(storyboard_id);
CREATE INDEX IF NOT EXISTS idx_storyboard_props_user_id ON storyboard_props(user_id);

-- 4. Extend Storyboard table with Production Status & Runtime Attributes
ALTER TABLE storyboards ADD COLUMN IF NOT EXISTS status VARCHAR(50) DEFAULT 'Storyboard';
ALTER TABLE storyboards ADD COLUMN IF NOT EXISTS fps NUMERIC(4, 2) DEFAULT 24.0;
ALTER TABLE storyboards ADD COLUMN IF NOT EXISTS target_runtime NUMERIC(8, 2) DEFAULT 60.0;
ALTER TABLE storyboards ADD COLUMN IF NOT EXISTS genre VARCHAR(100) DEFAULT 'Cinematic';
ALTER TABLE storyboards ADD COLUMN IF NOT EXISTS mood VARCHAR(100) DEFAULT 'Dramatic';
ALTER TABLE storyboards ADD COLUMN IF NOT EXISTS screenplay_text TEXT;

-- 5. Extend Shots table with Cinematic Production Specifications
ALTER TABLE shots ADD COLUMN IF NOT EXISTS shot_type VARCHAR(50) DEFAULT 'medium';
ALTER TABLE shots ADD COLUMN IF NOT EXISTS focal_length VARCHAR(50) DEFAULT '35mm';
ALTER TABLE shots ADD COLUMN IF NOT EXISTS lighting VARCHAR(100) DEFAULT 'natural';
ALTER TABLE shots ADD COLUMN IF NOT EXISTS dialogue TEXT;
ALTER TABLE shots ADD COLUMN IF NOT EXISTS transition VARCHAR(50) DEFAULT 'cut';
ALTER TABLE shots ADD COLUMN IF NOT EXISTS prop_ids JSONB DEFAULT '[]'::jsonb;
ALTER TABLE shots ADD COLUMN IF NOT EXISTS subtitles JSONB DEFAULT '[]'::jsonb;
ALTER TABLE shots ADD COLUMN IF NOT EXISTS prompt_components JSONB DEFAULT '{}'::jsonb;
ALTER TABLE shots ADD COLUMN IF NOT EXISTS active_version_id UUID;

-- 6. Trigger for updated_at on Bibles
DROP TRIGGER IF EXISTS update_storyboard_characters_updated_at ON storyboard_characters;
CREATE TRIGGER update_storyboard_characters_updated_at
    BEFORE UPDATE ON storyboard_characters
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_storyboard_locations_updated_at ON storyboard_locations;
CREATE TRIGGER update_storyboard_locations_updated_at
    BEFORE UPDATE ON storyboard_locations
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_storyboard_props_updated_at ON storyboard_props;
CREATE TRIGGER update_storyboard_props_updated_at
    BEFORE UPDATE ON storyboard_props
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();
