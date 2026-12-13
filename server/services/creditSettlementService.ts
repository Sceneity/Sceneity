import pool from '../config/db.js';
import creditWalletService from './creditWalletService.js';

/**
 * Reserve credits transactionally before generation starts.
 * Saves reservation audit to `ai_credit_ledger` and `credit_transactions`.
 */
export async function reserveGenerationCredits(client: any, { userId, generationId, amount, service, model }: any) {
    if (!Number.isSafeInteger(amount) || amount < 0) {
        throw new Error('INVALID_CREDIT_AMOUNT');
    }

    if (amount === 0) {
        return { reserved: 0, transactionId: null };
    }

    // 1. Consume / Reserve credits via wallet system
    const result = await creditWalletService.consumeCredits(client, {
        userId,
        credits: amount,
        reason: 'ai_generation_reservation',
        service: service || 'general',
        model: model || 'auto',
        isReservation: true,
        metadata: { generationId }
    });

    if (!result.success) {
        const err: any = new Error(result.error || 'INSUFFICIENT_CREDITS');
        err.status = 402;
        err.creditsNeeded = amount;
        err.creditsAvailable = result.creditsAvailable;
        throw err;
    }

    // 2. Insert into ai_credit_ledger audit table
    await client.query(
        `INSERT INTO ai_credit_ledger (user_id, generation_id, entry_type, amount)
         VALUES ($1, $2, 'reserve', $3)
         ON CONFLICT (generation_id, entry_type) DO NOTHING`,
        [userId, generationId, amount]
    );

    return {
        reserved: amount,
        transactionId: result.transactionId
    };
}

/**
 * Settle generation credits upon completion or release on failure.
 * @param {Object} params { generationId, userId, action: 'settle' | 'release', actualCredits }
 */
export async function settleGenerationCredits(client: any, { generationId, userId, action = 'settle', actualCredits = null }: any) {
    // Lock generation row
    const genResult = await client.query(
        `SELECT id, status, estimated_credits, actual_credits, reservation_transaction_id
         FROM ai_generations
         WHERE id = $1 AND user_id = $2
         FOR UPDATE`,
        [generationId, userId]
    );

    const generation = genResult.rows[0];
    if (!generation) {
        throw new Error('GENERATION_NOT_FOUND');
    }

    // Check if already settled or released
    const existing = await client.query(
        `SELECT entry_type FROM ai_credit_ledger
         WHERE generation_id = $1 AND entry_type IN ('settle', 'release')`,
        [generationId]
    );

    if (existing.rowCount > 0) {
        return { alreadySettled: true, entryType: existing.rows[0].entry_type };
    }

    const reservationTxId = generation.reservation_transaction_id;

    if (action === 'release') {
        // Release reservation back to wallet
        if (reservationTxId) {
            await creditWalletService.releaseReservation(client, reservationTxId);
        }

        await client.query(
            `INSERT INTO ai_credit_ledger (user_id, generation_id, entry_type, amount)
             VALUES ($1, $2, 'release', $3)
             ON CONFLICT (generation_id, entry_type) DO NOTHING`,
            [userId, generationId, generation.estimated_credits || 0]
        );

        await client.query(
            `UPDATE ai_generations
             SET status = 'cancelled', updated_at = NOW()
             WHERE id = $1 AND status != 'failed'`,
            [generationId]
        );

        return { settled: false, released: true };
    }

    // Settle actual credits
    const settledAmount = actualCredits !== null && Number.isSafeInteger(actualCredits)
        ? actualCredits
        : generation.estimated_credits;

    if (reservationTxId) {
        await creditWalletService.commitReservation(client, reservationTxId);
    }

    await client.query(
        `INSERT INTO ai_credit_ledger (user_id, generation_id, entry_type, amount)
         VALUES ($1, $2, 'settle', $3)
         ON CONFLICT (generation_id, entry_type) DO NOTHING`,
        [userId, generationId, settledAmount]
    );

    await client.query(
        `UPDATE ai_generations
         SET actual_credits = $2, updated_at = NOW()
         WHERE id = $1`,
        [generationId, settledAmount]
    );

    return { settled: true, actualCredits: settledAmount };
}

export default {
    reserveGenerationCredits,
    settleGenerationCredits
};
