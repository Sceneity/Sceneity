-- ═══════════════════════════════════════════════════════════════════════════════
-- Storyboard Studio — Phases 1 to 5 Comprehensive Migration
-- 1. Unified Shot Data Model & Ordering
-- 3. Character Outfits & References
-- 4. Location Variants & Prop References
-- ═══════════════════════════════════════════════════════════════════════════════

-- Phase 1: Expand Shots Table
ALTER TABLE shots 
ADD COLUMN IF NOT EXISTS order_index INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS framing VARCHAR(100),
ADD COLUMN IF NOT EXISTS composition VARCHAR(150),
ADD COLUMN IF NOT EXISTS mood VARCHAR(100),
ADD COLUMN IF NOT EXISTS action TEXT,
ADD COLUMN IF NOT EXISTS negative_prompt TEXT,
ADD COLUMN IF NOT EXISTS music VARCHAR(150),
ADD COLUMN IF NOT EXISTS character_id VARCHAR(100),
ADD COLUMN IF NOT EXISTS outfit_id VARCHAR(100),
ADD COLUMN IF NOT EXISTS location_variant_id VARCHAR(100),
ADD COLUMN IF NOT EXISTS continuity_lock JSONB DEFAULT '{"character": false, "location": false, "style": false, "wardrobe": false, "lighting": false}'::jsonb;

-- Populate order_index from shot_number where order_index is 0
UPDATE shots SET order_index = COALESCE(shot_number - 1, 0) WHERE order_index = 0 AND shot_number IS NOT NULL;

-- Create Index for high-performance order retrieval
CREATE INDEX IF NOT EXISTS idx_shots_order_index ON shots(scene_id, order_index);

-- Phase 3: Character Outfits & Multi-Angle References
CREATE TABLE IF NOT EXISTS storyboard_character_outfits (
    id VARCHAR(100) PRIMARY KEY,
    character_id VARCHAR(100) NOT NULL REFERENCES storyboard_characters(id) ON DELETE CASCADE,
    name VARCHAR(150) NOT NULL,
    description TEXT,
    style VARCHAR(100),
    color_palette VARCHAR(150),
    reference_image_url TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS storyboard_character_references (
    id VARCHAR(100) PRIMARY KEY,
    character_id VARCHAR(100) NOT NULL REFERENCES storyboard_characters(id) ON DELETE CASCADE,
    tag VARCHAR(50) NOT NULL DEFAULT 'face', -- 'face', 'full_body', 'profile', 'expression', 'wardrobe'
    image_url TEXT NOT NULL,
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_char_outfits ON storyboard_character_outfits(character_id);
CREATE INDEX IF NOT EXISTS idx_char_references ON storyboard_character_references(character_id);

-- Phase 4: Location Variants & Prop References
CREATE TABLE IF NOT EXISTS storyboard_location_variants (
    id VARCHAR(100) PRIMARY KEY,
    location_id VARCHAR(100) NOT NULL REFERENCES storyboard_locations(id) ON DELETE CASCADE,
    name VARCHAR(150) NOT NULL,
    environment_type VARCHAR(50) DEFAULT 'INT', -- 'INT', 'EXT'
    lighting VARCHAR(150),
    description TEXT,
    reference_image_url TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS storyboard_location_references (
    id VARCHAR(100) PRIMARY KEY,
    location_id VARCHAR(100) NOT NULL REFERENCES storyboard_locations(id) ON DELETE CASCADE,
    tag VARCHAR(50) NOT NULL DEFAULT 'environment',
    image_url TEXT NOT NULL,
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS storyboard_prop_references (
    id VARCHAR(100) PRIMARY KEY,
    prop_id VARCHAR(100) NOT NULL REFERENCES storyboard_props(id) ON DELETE CASCADE,
    tag VARCHAR(50) NOT NULL DEFAULT 'prop',
    image_url TEXT NOT NULL,
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_loc_variants ON storyboard_location_variants(location_id);
CREATE INDEX IF NOT EXISTS idx_loc_references ON storyboard_location_references(location_id);
CREATE INDEX IF NOT EXISTS idx_prop_references ON storyboard_prop_references(prop_id);
