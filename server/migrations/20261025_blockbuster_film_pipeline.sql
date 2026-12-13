-- ═══════════════════════════════════════════════════════════════════════════════
-- Migration: 20261025_blockbuster_film_pipeline.sql
-- Description: Blockbuster Superhero Film Pipeline Schema (Project -> Film -> Sequence -> Scene -> Beat -> Shot -> Take -> Clip)
--              1. Hierarchy: Sequences, Beats, Takes, Clips
--              2. Bibles & Variants: Character Variants (costume/damage/age), Vehicles, Creatures, Assets
--              3. Specialized Notes: VFX Notes (simulations, CG assets), Sound Notes (Foley, cues, intensity)
--              4. Export Jobs & Previs Metadata tracking with soft-deletes and versioning
-- ═══════════════════════════════════════════════════════════════════════════════

-- 1. Universe & Multi-film Franchise Support on Storyboards
ALTER TABLE storyboards ADD COLUMN IF NOT EXISTS universe_id VARCHAR(100);
ALTER TABLE storyboards ADD COLUMN IF NOT EXISTS franchise_timeline_year NUMERIC(8, 2);
ALTER TABLE storyboards ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMP WITH TIME ZONE;
ALTER TABLE storyboards ADD COLUMN IF NOT EXISTS version INT DEFAULT 1;

CREATE INDEX IF NOT EXISTS idx_storyboards_universe ON storyboards(universe_id);
CREATE INDEX IF NOT EXISTS idx_storyboards_deleted ON storyboards(deleted_at);

-- 2. Sequences Table
CREATE TABLE IF NOT EXISTS sequences (
    id VARCHAR(100) PRIMARY KEY,
    storyboard_id VARCHAR(100) NOT NULL REFERENCES storyboards(id) ON DELETE CASCADE,
    sequence_number INT NOT NULL,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    dramatic_goal TEXT,
    pacing VARCHAR(50) DEFAULT 'moderate',
    color_palette VARCHAR(255),
    estimated_duration NUMERIC(8, 2) DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    deleted_at TIMESTAMP WITH TIME ZONE
);
CREATE INDEX IF NOT EXISTS idx_sequences_storyboard ON sequences(storyboard_id);
CREATE INDEX IF NOT EXISTS idx_sequences_deleted ON sequences(deleted_at);

-- 3. Scenes Extensions (Link to Sequence & Blockbuster Flags)
ALTER TABLE scenes ADD COLUMN IF NOT EXISTS sequence_id VARCHAR(100) REFERENCES sequences(id) ON DELETE SET NULL;
ALTER TABLE scenes ADD COLUMN IF NOT EXISTS vfx_flag BOOLEAN DEFAULT false;
ALTER TABLE scenes ADD COLUMN IF NOT EXISTS stunt_flag BOOLEAN DEFAULT false;
ALTER TABLE scenes ADD COLUMN IF NOT EXISTS dramatic_question TEXT;
ALTER TABLE scenes ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMP WITH TIME ZONE;
ALTER TABLE scenes ADD COLUMN IF NOT EXISTS version INT DEFAULT 1;

CREATE INDEX IF NOT EXISTS idx_scenes_sequence_id ON scenes(sequence_id);
CREATE INDEX IF NOT EXISTS idx_scenes_deleted ON scenes(deleted_at);

-- 4. Beats Table (Three-Act, Hero's Journey, Save The Cat beat sheet)
CREATE TABLE IF NOT EXISTS beats (
    id VARCHAR(100) PRIMARY KEY,
    storyboard_id VARCHAR(100) NOT NULL REFERENCES storyboards(id) ON DELETE CASCADE,
    scene_id VARCHAR(100) REFERENCES scenes(id) ON DELETE SET NULL,
    beat_number INT NOT NULL,
    template_type VARCHAR(50) DEFAULT 'hero_journey', -- 'three_act', 'hero_journey', 'save_the_cat', 'custom'
    title VARCHAR(255) NOT NULL,
    description TEXT,
    emotional_intensity INT DEFAULT 5, -- 1 to 10
    conflict TEXT,
    resolution TEXT,
    characters_involved JSONB DEFAULT '[]'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    deleted_at TIMESTAMP WITH TIME ZONE
);
CREATE INDEX IF NOT EXISTS idx_beats_storyboard ON beats(storyboard_id);
CREATE INDEX IF NOT EXISTS idx_beats_scene ON beats(scene_id);
CREATE INDEX IF NOT EXISTS idx_beats_deleted ON beats(deleted_at);

-- 5. Shots Extensions (Optics, Coverage & Cinematic Flags)
ALTER TABLE shots ADD COLUMN IF NOT EXISTS beat_id VARCHAR(100) REFERENCES beats(id) ON DELETE SET NULL;
ALTER TABLE shots ADD COLUMN IF NOT EXISTS sequence_id VARCHAR(100) REFERENCES sequences(id) ON DELETE SET NULL;
ALTER TABLE shots ADD COLUMN IF NOT EXISTS shot_size VARCHAR(50) DEFAULT 'wide'; -- ECU, CU, MCU, MS, MLS, WS, VWS, EWS
ALTER TABLE shots ADD COLUMN IF NOT EXISTS lens_mm INT DEFAULT 35;
ALTER TABLE shots ADD COLUMN IF NOT EXISTS aperture VARCHAR(20) DEFAULT 'f/2.8';
ALTER TABLE shots ADD COLUMN IF NOT EXISTS framerate INT DEFAULT 24;
ALTER TABLE shots ADD COLUMN IF NOT EXISTS sfx_cue TEXT;
ALTER TABLE shots ADD COLUMN IF NOT EXISTS music_cue TEXT;
ALTER TABLE shots ADD COLUMN IF NOT EXISTS vfx_flag BOOLEAN DEFAULT false;
ALTER TABLE shots ADD COLUMN IF NOT EXISTS vfx_complexity VARCHAR(50) DEFAULT 'none'; -- none, low, medium, high, hero
ALTER TABLE shots ADD COLUMN IF NOT EXISTS transition VARCHAR(50) DEFAULT 'CUT TO:';
ALTER TABLE shots ADD COLUMN IF NOT EXISTS multi_panels JSONB DEFAULT '[]'::jsonb; -- start, middle, end frames for image-to-video
ALTER TABLE shots ADD COLUMN IF NOT EXISTS safe_frame_overlay VARCHAR(50) DEFAULT '16:9';
ALTER TABLE shots ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMP WITH TIME ZONE;
ALTER TABLE shots ADD COLUMN IF NOT EXISTS version INT DEFAULT 1;

CREATE INDEX IF NOT EXISTS idx_shots_beat ON shots(beat_id);
CREATE INDEX IF NOT EXISTS idx_shots_deleted ON shots(deleted_at);

-- 6. Takes Table (Multi-take Generation & Review)
CREATE TABLE IF NOT EXISTS takes (
    id VARCHAR(100) PRIMARY KEY,
    shot_id VARCHAR(100) NOT NULL REFERENCES shots(id) ON DELETE CASCADE,
    take_number INT NOT NULL,
    status VARCHAR(50) DEFAULT 'completed', -- 'queued', 'generating', 'completed', 'failed', 'selected'
    image_url TEXT,
    video_url TEXT,
    thumbnail_url TEXT,
    prompt TEXT,
    negative_prompt TEXT,
    seed BIGINT,
    model VARCHAR(100),
    generation_params JSONB DEFAULT '{}'::jsonb,
    rating INT DEFAULT 0, -- 1 to 5 stars
    is_selected BOOLEAN DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    deleted_at TIMESTAMP WITH TIME ZONE
);
CREATE INDEX IF NOT EXISTS idx_takes_shot ON takes(shot_id);
CREATE INDEX IF NOT EXISTS idx_takes_selected ON takes(is_selected);
CREATE INDEX IF NOT EXISTS idx_takes_deleted ON takes(deleted_at);

-- 7. Character Variants Table (Costumes, Battle Damage, Aging)
CREATE TABLE IF NOT EXISTS character_variants (
    id VARCHAR(100) PRIMARY KEY,
    character_id VARCHAR(100) NOT NULL REFERENCES storyboard_characters(id) ON DELETE CASCADE,
    variant_name VARCHAR(255) NOT NULL, -- e.g. "Battle-Damaged Armor", "Casual Undercover", "Origin 1980s"
    costume_description TEXT,
    damage_state TEXT, -- 'pristine', 'scratched', 'heavy_burns', 'torn'
    hair_variant VARCHAR(100),
    palette VARCHAR(255),
    reference_images JSONB DEFAULT '[]'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    deleted_at TIMESTAMP WITH TIME ZONE
);
CREATE INDEX IF NOT EXISTS idx_char_variants_char ON character_variants(character_id);

-- 8. Vehicles Table
CREATE TABLE IF NOT EXISTS storyboard_vehicles (
    id VARCHAR(100) PRIMARY KEY,
    storyboard_id VARCHAR(100) NOT NULL REFERENCES storyboards(id) ON DELETE CASCADE,
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    vehicle_type VARCHAR(100) DEFAULT 'Ground', -- 'Ground', 'Air', 'Water', 'Space', 'Exotic'
    description TEXT,
    driver_owner VARCHAR(100),
    color VARCHAR(100),
    weapons_or_mods TEXT,
    reference_images JSONB DEFAULT '[]'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    deleted_at TIMESTAMP WITH TIME ZONE
);
CREATE INDEX IF NOT EXISTS idx_vehicles_storyboard ON storyboard_vehicles(storyboard_id);

-- 9. Creatures & Assets Table
CREATE TABLE IF NOT EXISTS storyboard_creatures_assets (
    id VARCHAR(100) PRIMARY KEY,
    storyboard_id VARCHAR(100) NOT NULL REFERENCES storyboards(id) ON DELETE CASCADE,
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    category VARCHAR(100) DEFAULT 'Creature', -- 'Creature', 'Alien', 'Robotic / Android', 'Mystical Asset'
    scale VARCHAR(100), -- 'Humanoid', 'Gigantic', 'Microscopic'
    description TEXT,
    vfx_requirements TEXT,
    reference_images JSONB DEFAULT '[]'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    deleted_at TIMESTAMP WITH TIME ZONE
);
CREATE INDEX IF NOT EXISTS idx_creatures_assets_sb ON storyboard_creatures_assets(storyboard_id);

-- 10. VFX Notes Table (Blockbuster Previs & Simulations)
CREATE TABLE IF NOT EXISTS vfx_notes (
    id VARCHAR(100) PRIMARY KEY,
    shot_id VARCHAR(100) REFERENCES shots(id) ON DELETE CASCADE,
    scene_id VARCHAR(100) REFERENCES scenes(id) ON DELETE CASCADE,
    storyboard_id VARCHAR(100) NOT NULL REFERENCES storyboards(id) ON DELETE CASCADE,
    simulation_type VARCHAR(100), -- 'fire', 'smoke', 'destruction', 'particles', 'energy_blasts', 'water', 'none'
    cg_assets_needed JSONB DEFAULT '[]'::jsonb,
    plates_needed JSONB DEFAULT '[]'::jsonb,
    complexity_rating VARCHAR(50) DEFAULT 'medium', -- 'low', 'medium', 'high', 'hero'
    vendor_assignment VARCHAR(100),
    status VARCHAR(50) DEFAULT 'planned', -- 'planned', 'in_previs', 'approved', 'final'
    previs_data JSONB DEFAULT '{}'::jsonb, -- 3D camera trajectory, focal length, field of view
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    deleted_at TIMESTAMP WITH TIME ZONE
);
CREATE INDEX IF NOT EXISTS idx_vfx_notes_shot ON vfx_notes(shot_id);
CREATE INDEX IF NOT EXISTS idx_vfx_notes_sb ON vfx_notes(storyboard_id);

-- 11. Sound & Music Notes Table
CREATE TABLE IF NOT EXISTS sound_notes (
    id VARCHAR(100) PRIMARY KEY,
    shot_id VARCHAR(100) REFERENCES shots(id) ON DELETE CASCADE,
    scene_id VARCHAR(100) REFERENCES scenes(id) ON DELETE CASCADE,
    storyboard_id VARCHAR(100) NOT NULL REFERENCES storyboards(id) ON DELETE CASCADE,
    dialogue_notes TEXT,
    foley_cues TEXT,
    sfx_cues TEXT,
    ambience TEXT,
    music_theme VARCHAR(100),
    emotional_intensity INT DEFAULT 5,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    deleted_at TIMESTAMP WITH TIME ZONE
);
CREATE INDEX IF NOT EXISTS idx_sound_notes_shot ON sound_notes(shot_id);
CREATE INDEX IF NOT EXISTS idx_sound_notes_sb ON sound_notes(storyboard_id);

-- 12. Export Jobs Table
CREATE TABLE IF NOT EXISTS export_jobs (
    id VARCHAR(100) PRIMARY KEY,
    storyboard_id VARCHAR(100) NOT NULL REFERENCES storyboards(id) ON DELETE CASCADE,
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    export_type VARCHAR(50) NOT NULL, -- 'pdf', 'animatic_mp4', 'otio', 'edl', 'fountain', 'docx', 'previs_json'
    status VARCHAR(50) DEFAULT 'queued', -- 'queued', 'processing', 'completed', 'failed'
    output_url TEXT,
    file_size BIGINT,
    progress INT DEFAULT 0,
    metadata JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    completed_at TIMESTAMP WITH TIME ZONE
);
CREATE INDEX IF NOT EXISTS idx_export_jobs_sb ON export_jobs(storyboard_id);
CREATE INDEX IF NOT EXISTS idx_export_jobs_user ON export_jobs(user_id);
