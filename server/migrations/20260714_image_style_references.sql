BEGIN;

ALTER TABLE image_generations
    ADD COLUMN IF NOT EXISTS reference_image_url TEXT,
    ADD COLUMN IF NOT EXISTS reference_type VARCHAR(32),
    ADD COLUMN IF NOT EXISTS reference_source VARCHAR(32),
    ADD COLUMN IF NOT EXISTS reference_strength NUMERIC(4, 3);

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint
        WHERE conname = 'chk_image_generations_reference_type'
    ) THEN
        ALTER TABLE image_generations
            ADD CONSTRAINT chk_image_generations_reference_type
            CHECK (reference_type IS NULL OR reference_type = 'style');
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint
        WHERE conname = 'chk_image_generations_reference_strength'
    ) THEN
        ALTER TABLE image_generations
            ADD CONSTRAINT chk_image_generations_reference_strength
            CHECK (reference_strength IS NULL OR reference_strength BETWEEN 0.1 AND 1.0);
    END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_image_generations_user_reference_created
    ON image_generations (user_id, reference_type, created_at DESC)
    WHERE reference_image_url IS NOT NULL;

COMMIT;
