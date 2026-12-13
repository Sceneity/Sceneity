-- ─────────────────────────────────────────────────────────────────────────────
-- Migration: 20260925_story_and_script_studio.sql
-- Description: Phase 1 Tables for Story Engine (Premise/Logline/Acts/Outline)
--              and Script Studio (Screenplay Blocks with INT/EXT/Dialogue/Transitions)
-- ─────────────────────────────────────────────────────────────────────────────

-- 1. Stories Table
CREATE TABLE IF NOT EXISTS stories (
    id VARCHAR(100) PRIMARY KEY,
    storyboard_id VARCHAR(100) NOT NULL REFERENCES storyboards(id) ON DELETE CASCADE,
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    premise TEXT,
    logline TEXT,
    synopsis TEXT,
    genre VARCHAR(100) DEFAULT 'Drama',
    tone VARCHAR(100) DEFAULT 'Cinematic',
    target_audience VARCHAR(100),
    themes JSONB DEFAULT '[]'::jsonb,
    characters_suggested JSONB DEFAULT '[]'::jsonb,
    act_structure JSONB DEFAULT '{"acts": []}'::jsonb,
    outline TEXT,
    status VARCHAR(30) DEFAULT 'draft',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_stories_storyboard_id ON stories(storyboard_id);
CREATE INDEX IF NOT EXISTS idx_stories_user_id ON stories(user_id);

-- 2. Script Blocks Table
CREATE TABLE IF NOT EXISTS script_blocks (
    id VARCHAR(100) PRIMARY KEY,
    storyboard_id VARCHAR(100) NOT NULL REFERENCES storyboards(id) ON DELETE CASCADE,
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    block_type VARCHAR(30) NOT NULL, -- 'scene_heading', 'action', 'character', 'dialogue', 'parenthetical', 'transition', 'shot'
    content TEXT NOT NULL DEFAULT '',
    order_index INTEGER NOT NULL DEFAULT 0,
    scene_id VARCHAR(100) REFERENCES scenes(id) ON DELETE SET NULL,
    metadata JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_script_blocks_storyboard_id ON script_blocks(storyboard_id);
CREATE INDEX IF NOT EXISTS idx_script_blocks_order ON script_blocks(storyboard_id, order_index);
CREATE INDEX IF NOT EXISTS idx_script_blocks_scene_id ON script_blocks(scene_id);

-- 3. Triggers for updated_at
DROP TRIGGER IF EXISTS update_stories_updated_at ON stories;
CREATE TRIGGER update_stories_updated_at
    BEFORE UPDATE ON stories
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_script_blocks_updated_at ON script_blocks;
CREATE TRIGGER update_script_blocks_updated_at
    BEFORE UPDATE ON script_blocks
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();
