-- ─────────────────────────────────────────────────────────────────────────────
-- Migration: 20260926_storyboard_film_pipeline_pro.sql
-- Description: Comprehensive Film Production Pipeline Schema Extension:
--              1. Storyboards: logline, synopsis, story beats, act structure, character arcs, production status
--              2. Scenes: heading, int_ext, time_of_day, objective, emotional beat, actions, dialogues, pacing, production status
--              3. Shots: purpose, production status, takes array, selected take, references, continuity notes
--              4. Characters: voice profile, physical traits, personality, emotional states, outfits array, character arc
--              5. Locations: architecture, color palette, weather, lighting, variants array, reference images
-- ─────────────────────────────────────────────────────────────────────────────

-- 1. Storyboards Extension
ALTER TABLE storyboards ADD COLUMN IF NOT EXISTS production_status VARCHAR(50) DEFAULT 'DRAFT';
ALTER TABLE storyboards ADD COLUMN IF NOT EXISTS logline TEXT;
ALTER TABLE storyboards ADD COLUMN IF NOT EXISTS synopsis TEXT;
ALTER TABLE storyboards ADD COLUMN IF NOT EXISTS story_beats JSONB DEFAULT '[]'::jsonb;
ALTER TABLE storyboards ADD COLUMN IF NOT EXISTS act_structure JSONB DEFAULT '{}'::jsonb;
ALTER TABLE storyboards ADD COLUMN IF NOT EXISTS character_arcs JSONB DEFAULT '[]'::jsonb;
ALTER TABLE storyboards ADD COLUMN IF NOT EXISTS screenplay_raw TEXT;

-- 2. Scenes Extension
ALTER TABLE scenes ADD COLUMN IF NOT EXISTS heading VARCHAR(255);
ALTER TABLE scenes ADD COLUMN IF NOT EXISTS int_ext VARCHAR(50) DEFAULT 'INT';
ALTER TABLE scenes ADD COLUMN IF NOT EXISTS time_of_day VARCHAR(100) DEFAULT 'DAY';
ALTER TABLE scenes ADD COLUMN IF NOT EXISTS objective TEXT;
ALTER TABLE scenes ADD COLUMN IF NOT EXISTS emotional_beat TEXT;
ALTER TABLE scenes ADD COLUMN IF NOT EXISTS actions JSONB DEFAULT '[]'::jsonb;
ALTER TABLE scenes ADD COLUMN IF NOT EXISTS dialogues JSONB DEFAULT '[]'::jsonb;
ALTER TABLE scenes ADD COLUMN IF NOT EXISTS pacing VARCHAR(50) DEFAULT 'moderate';
ALTER TABLE scenes ADD COLUMN IF NOT EXISTS production_status VARCHAR(50) DEFAULT 'DRAFT';

-- 3. Shots Extension
ALTER TABLE shots ADD COLUMN IF NOT EXISTS purpose VARCHAR(255);
ALTER TABLE shots ADD COLUMN IF NOT EXISTS production_status VARCHAR(50) DEFAULT 'DRAFT';
ALTER TABLE shots ADD COLUMN IF NOT EXISTS takes JSONB DEFAULT '[]'::jsonb;
ALTER TABLE shots ADD COLUMN IF NOT EXISTS selected_take_id VARCHAR(100);
ALTER TABLE shots ADD COLUMN IF NOT EXISTS "references" JSONB DEFAULT '[]'::jsonb;
ALTER TABLE shots ADD COLUMN IF NOT EXISTS continuity_notes TEXT;

-- 4. Characters Extension
ALTER TABLE storyboard_characters ADD COLUMN IF NOT EXISTS personality TEXT;
ALTER TABLE storyboard_characters ADD COLUMN IF NOT EXISTS voice_profile VARCHAR(100);
ALTER TABLE storyboard_characters ADD COLUMN IF NOT EXISTS body_reference TEXT;
ALTER TABLE storyboard_characters ADD COLUMN IF NOT EXISTS hair VARCHAR(100);
ALTER TABLE storyboard_characters ADD COLUMN IF NOT EXISTS eyes VARCHAR(100);
ALTER TABLE storyboard_characters ADD COLUMN IF NOT EXISTS skin VARCHAR(100);
ALTER TABLE storyboard_characters ADD COLUMN IF NOT EXISTS accessories JSONB DEFAULT '[]'::jsonb;
ALTER TABLE storyboard_characters ADD COLUMN IF NOT EXISTS emotional_states JSONB DEFAULT '[]'::jsonb;
ALTER TABLE storyboard_characters ADD COLUMN IF NOT EXISTS character_arc TEXT;
ALTER TABLE storyboard_characters ADD COLUMN IF NOT EXISTS outfits JSONB DEFAULT '[]'::jsonb;

-- 5. Locations Extension
ALTER TABLE storyboard_locations ADD COLUMN IF NOT EXISTS architecture VARCHAR(255);
ALTER TABLE storyboard_locations ADD COLUMN IF NOT EXISTS color_palette VARCHAR(255);
ALTER TABLE storyboard_locations ADD COLUMN IF NOT EXISTS weather VARCHAR(100);
ALTER TABLE storyboard_locations ADD COLUMN IF NOT EXISTS lighting_setup VARCHAR(255);
ALTER TABLE storyboard_locations ADD COLUMN IF NOT EXISTS int_ext VARCHAR(50) DEFAULT 'INT';
ALTER TABLE storyboard_locations ADD COLUMN IF NOT EXISTS time_of_day VARCHAR(100) DEFAULT 'DAY';
ALTER TABLE storyboard_locations ADD COLUMN IF NOT EXISTS reference_images JSONB DEFAULT '[]'::jsonb;
ALTER TABLE storyboard_locations ADD COLUMN IF NOT EXISTS variants JSONB DEFAULT '[]'::jsonb;

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_storyboards_status ON storyboards(production_status);
CREATE INDEX IF NOT EXISTS idx_scenes_status ON scenes(production_status);
CREATE INDEX IF NOT EXISTS idx_shots_status ON shots(production_status);
