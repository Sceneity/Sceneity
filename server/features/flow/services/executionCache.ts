import crypto from 'crypto';
import pool from '../../../config/db.js';

/**
 * Calculates a deterministic SHA-256 fingerprint for a node's execution context.
 */
export function computeNodeExecutionHash(nodeType: any, config: Record<string, any> = {}, inputs: Record<string, any> = {}, provider = '', model = '') {
    // Sort keys for deterministic JSON serialization
    const sortObject = (obj: any): any => {
        if (!obj || typeof obj !== 'object') return obj;
        if (Array.isArray(obj)) return obj.map(sortObject);
        return Object.keys(obj)
            .sort()
            .reduce((acc: Record<string, any>, key) => {
                acc[key] = sortObject(obj[key]);
                return acc;
            }, {} as Record<string, any>);
    };

    const payload = JSON.stringify({
        nodeType,
        config: sortObject(config),
        inputs: sortObject(inputs),
        provider: String(provider || ''),
        model: String(model || '')
    });

    return crypto.createHash('sha256').update(payload).digest('hex');
}

/**
 * Checks if a prior successful execution with this hash exists.
 * Returns the cached output payload if found, or null otherwise.
 */
export async function checkExecutionCache(executionHash: any) {
    if (!executionHash) return null;

    try {
        const query = `
            SELECT outputs, config, credits_used, completed_at
            FROM flow_node_runs
            WHERE execution_hash = $1 AND status = 'COMPLETED'
            ORDER BY completed_at DESC
            LIMIT 1
        `;
        const res = await pool.query(query, [executionHash]);
        if (res.rows.length > 0) {
            return {
                cached: true,
                outputs: res.rows[0].outputs,
                originalCompletedAt: res.rows[0].completed_at
            };
        }
        return null;
    } catch (err: any) {
        console.warn('[ExecutionCache] Cache lookup warning:', err.message);
        return null;
    }
}
