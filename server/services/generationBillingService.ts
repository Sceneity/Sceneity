import { deductCredits } from '../middlewares/pricingMiddleware.js';
import { consumeCredits, commitReservation, releaseReservation } from './creditWalletService.js';
import pool from '../config/db.js';

const ERROR_OUTPUT_PATTERN = /^(?:❌\s*)?(?:error|generation failed|all providers failed|provider unavailable|request timed out|cancelled|canceled)\b/i;

export const getGenerationOperationId = (req: any, fallback = null) => {
    const value = req?.get?.('idempotency-key')
        || req?.headers?.['idempotency-key']
        || req?.body?.operationId
        || req?.body?.requestId
        || fallback;
    const normalized = String(value || '').trim();
    return normalized ? normalized.slice(0, 255) : null;
};

export const isGeneratedUrl = (value: any) => {
    const url = String(value || '').trim();
    return Boolean(url) && /^(https?:\/\/|data:|blob:|\/uploads\/|uploads\/)/i.test(url);
};

export const isGeneratedBinary = (value: any) => {
    if (Buffer.isBuffer(value)) return value.length > 0;
    if (value instanceof Uint8Array) return value.byteLength > 0;
    if (value instanceof ArrayBuffer) return value.byteLength > 0;
    return false;
};

export const isSuccessfulGeneration = ({ success = true, kind = 'operation', output, status, mock = false }: Record<string, any> = {}) => {
    if (success !== true || mock === true) return false;
    const normalizedStatus = String(status || '').toLowerCase();
    if (['failed', 'error', 'cancelled', 'canceled', 'timed_out', 'timeout'].includes(normalizedStatus)) return false;
    if (kind === 'image' || kind === 'video' || kind === 'audio') {
        return isGeneratedUrl(output) || isGeneratedBinary(output);
    }
    if (kind === 'text') {
        const text = String(output || '').trim();
        return text.length > 0 && !ERROR_OUTPUT_PATTERN.test(text);
    }
    return output !== null && output !== undefined && output !== false;
};

export const chargeSuccessfulGeneration = async ({
    req, userId, amount, reason, service, model = null, operationId = null, outcome, metadata = {}
}: any): Promise<Record<string, any>> => {
    if (!isSuccessfulGeneration(outcome)) {
        return {
            success: true,
            charged: false,
            creditsCharged: 0,
            remainingCredits: null,
            skippedReason: 'generation_not_completed'
        };
    }

    const deduction: any = await deductCredits(userId, amount, reason, {
        service,
        model,
        operationId: getGenerationOperationId(req, operationId),
        metadata: { ...metadata, generationSucceeded: true }
    });
    return {
        ...deduction,
        charged: deduction.success && !deduction.duplicate,
        creditsCharged: deduction.success && !deduction.duplicate ? Number(amount) || 0 : 0
    };
};

export const reserveGenerationCredits = async ({
    req, userId, amount, reason, service, model = null, operationId = null, metadata = {}
}: any): Promise<Record<string, any>> => {
    const client = await pool.connect();
    try {
        await client.query('BEGIN');
        const reservation = await consumeCredits(client, {
            userId,
            amount,
            reason,
            service,
            model,
            metadata: { ...metadata, generationPhase: 'reservation' },
            idempotencyKey: getGenerationOperationId(req, operationId),
            isReservation: true
        });

        if (!reservation.success) {
            await client.query('ROLLBACK');
            return reservation;
        }

        await client.query('COMMIT');
        return reservation;
    } catch (error: any) {
        await client.query('ROLLBACK').catch(() => {});
        console.error('Credit reservation error:', error);
        return { success: false, error: error.message };
    } finally {
        client.release();
    }
};

export const commitGenerationCredits = async (transactionId: any, _actualAmount?: any) => {
    const client = await pool.connect();
    try {
        await client.query('BEGIN');
        const success = await commitReservation(client, transactionId);
        if (success) {
            await client.query('COMMIT');
        } else {
            await client.query('ROLLBACK');
        }
        return success;
    } catch (error) {
        await client.query('ROLLBACK').catch(() => {});
        console.error('Credit commit error:', error);
        return false;
    } finally {
        client.release();
    }
};

export const releaseGenerationCredits = async (transactionId: any) => {
    const client = await pool.connect();
    try {
        await client.query('BEGIN');
        const success = await releaseReservation(client, transactionId);
        if (success) {
            await client.query('COMMIT');
        } else {
            await client.query('ROLLBACK');
        }
        return success;
    } catch (error) {
        await client.query('ROLLBACK').catch(() => {});
        console.error('Credit release error:', error);
        return false;
    } finally {
        client.release();
    }
};

export default {
    getGenerationOperationId,
    isGeneratedUrl,
    isGeneratedBinary,
    isSuccessfulGeneration,
    chargeSuccessfulGeneration,
    reserveGenerationCredits,
    commitGenerationCredits,
    releaseGenerationCredits
};
