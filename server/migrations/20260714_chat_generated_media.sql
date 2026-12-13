BEGIN;

ALTER TABLE image_generations
    ADD COLUMN IF NOT EXISTS chat_id UUID,
    ADD COLUMN IF NOT EXISTS message_id UUID;

ALTER TABLE video_generations
    ADD COLUMN IF NOT EXISTS chat_id UUID,
    ADD COLUMN IF NOT EXISTS message_id UUID;

ALTER TABLE audio_generations
    ADD COLUMN IF NOT EXISTS chat_id UUID,
    ADD COLUMN IF NOT EXISTS message_id UUID;

ALTER TABLE video_generations
    ALTER COLUMN video_url DROP NOT NULL;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_image_generations_chat') THEN
        ALTER TABLE image_generations
            ADD CONSTRAINT fk_image_generations_chat
            FOREIGN KEY (chat_id) REFERENCES chats(id) ON DELETE CASCADE;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_image_generations_message') THEN
        ALTER TABLE image_generations
            ADD CONSTRAINT fk_image_generations_message
            FOREIGN KEY (message_id) REFERENCES chat_messages(id) ON DELETE CASCADE;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_video_generations_chat') THEN
        ALTER TABLE video_generations
            ADD CONSTRAINT fk_video_generations_chat
            FOREIGN KEY (chat_id) REFERENCES chats(id) ON DELETE CASCADE;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_video_generations_message') THEN
        ALTER TABLE video_generations
            ADD CONSTRAINT fk_video_generations_message
            FOREIGN KEY (message_id) REFERENCES chat_messages(id) ON DELETE CASCADE;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_audio_generations_chat') THEN
        ALTER TABLE audio_generations
            ADD CONSTRAINT fk_audio_generations_chat
            FOREIGN KEY (chat_id) REFERENCES chats(id) ON DELETE CASCADE;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_audio_generations_message') THEN
        ALTER TABLE audio_generations
            ADD CONSTRAINT fk_audio_generations_message
            FOREIGN KEY (message_id) REFERENCES chat_messages(id) ON DELETE CASCADE;
    END IF;
END $$;

CREATE UNIQUE INDEX IF NOT EXISTS idx_image_generations_message
    ON image_generations (message_id) WHERE message_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_image_generations_chat
    ON image_generations (chat_id, created_at DESC);
CREATE UNIQUE INDEX IF NOT EXISTS idx_video_generations_message
    ON video_generations (message_id) WHERE message_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_video_generations_chat
    ON video_generations (chat_id, created_at DESC);
CREATE UNIQUE INDEX IF NOT EXISTS idx_audio_generations_message
    ON audio_generations (message_id) WHERE message_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_audio_generations_chat
    ON audio_generations (chat_id, created_at DESC);

COMMIT;
