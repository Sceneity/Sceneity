import pool from '../config/db.js';
import { dispatchJob, QUEUE_NAMES, isRedisAvailable } from '../workers/queues/queueManager.js';

/**
 * Dispatch pending outbox records to BullMQ in small transactional batches.
 * Guarantees at-least-once delivery with deduplication via BullMQ job IDs.
 */
export async function dispatchOutboxBatch(batchSize = 25) {
    const redisUp = await isRedisAvailable();
    if (!redisUp) {
        return { dispatched: 0, reason: 'redis_offline' };
    }

    const client = await pool.connect();
    let dispatched = 0;

    try {
        await client.query('BEGIN');

        // Lock batch using FOR UPDATE SKIP LOCKED to prevent concurrent duplicate worker grabs
        const result = await client.query(
            `SELECT id, generation_id, user_id, event_type, payload
             FROM generation_outbox
             WHERE published_at IS NULL
             ORDER BY id ASC
             LIMIT $1
             FOR UPDATE SKIP LOCKED`,
            [batchSize]
        );

        for (const event of result.rows) {
            const payload = event.payload || {};
            const queueTarget = payload.modality === 'video'
                ? QUEUE_NAMES.VIDEO
                : payload.modality === 'voice' || payload.modality === 'music' || payload.modality === 'audio'
                    ? QUEUE_NAMES.AUDIO
                    : QUEUE_NAMES.IMAGE;

            try {
                await dispatchJob(queueTarget, 'process-ai-generation', {
                    generationId: event.generation_id,
                    userId: event.user_id,
                    ...payload
                }, {
                    jobId: event.generation_id
                });

                await client.query(
                    `UPDATE generation_outbox
                     SET published_at = NOW(),
                         attempts = attempts + 1,
                         last_error_code = NULL
                     WHERE id = $1`,
                    [event.id]
                );

                dispatched++;
            } catch (queueErr: any) {
                console.warn(`[OutboxDispatcher] Failed to enqueue event ${event.id}:`, queueErr.message);
                await client.query(
                    `UPDATE generation_outbox
                     SET attempts = attempts + 1,
                         last_error_code = $2
                     WHERE id = $1`,
                    [event.id, queueErr.message.slice(0, 100)]
                );
            }
        }

        await client.query('COMMIT');
        return { dispatched };
    } catch (error) {
        await client.query('ROLLBACK');
        console.error('[OutboxDispatcher] Batch dispatch transaction error:', error);
        throw error;
    } finally {
        client.release();
    }
}

/**
 * Background loop runner for outbox
 */
let outboxInterval: any = null;
export function startOutboxDispatcher(intervalMs = 3000) {
    if (outboxInterval) return;
    outboxInterval = setInterval(async () => {
        try {
            await dispatchOutboxBatch();
        } catch {
            // Logged in dispatchOutboxBatch
        }
    }, intervalMs);
    console.log(`📦 [OutboxDispatcher] Outbox background poller started (interval: ${intervalMs}ms)`);
}

export function stopOutboxDispatcher() {
    if (outboxInterval) {
        clearInterval(outboxInterval);
        outboxInterval = null;
    }
}
