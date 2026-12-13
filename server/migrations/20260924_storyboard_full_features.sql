-- ─────────────────────────────────────────────────────────────────────────────
-- Migration: 20260924_storyboard_full_features.sql
-- Description: Enhances Storyboard Studio with indexes, updated_at triggers,
--              audio asset links, and performance optimizations.
-- ─────────────────────────────────────────────────────────────────────────────

-- 1. Ensure updated_at exists on scenes
ALTER TABLE scenes ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW();

-- 2. Ensure audio_asset_id exists on shots
ALTER TABLE shots ADD COLUMN IF NOT EXISTS audio_asset_id UUID;

-- 3. Ensure indexes for high performance query lookups
CREATE INDEX IF NOT EXISTS idx_storyboards_user_id ON storyboards(user_id);
CREATE INDEX IF NOT EXISTS idx_storyboards_updated_at ON storyboards(updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_scenes_storyboard_id ON scenes(storyboard_id);
CREATE INDEX IF NOT EXISTS idx_scenes_scene_number ON scenes(scene_number);
CREATE INDEX IF NOT EXISTS idx_shots_scene_id ON shots(scene_id);
CREATE INDEX IF NOT EXISTS idx_shots_shot_number ON shots(shot_number);
CREATE INDEX IF NOT EXISTS idx_shot_generations_shot_id ON shot_generations(shot_id);
CREATE INDEX IF NOT EXISTS idx_shot_generations_user_id ON shot_generations(user_id);

-- 4. Update trigger for scenes updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS update_scenes_updated_at ON scenes;
CREATE TRIGGER update_scenes_updated_at
    BEFORE UPDATE ON scenes
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_storyboards_updated_at ON storyboards;
CREATE TRIGGER update_storyboards_updated_at
    BEFORE UPDATE ON storyboards
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();
