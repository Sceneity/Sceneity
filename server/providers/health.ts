/**
 * Provider Health & Circuit Breaker System - Sceneity / Intellstudio
 * 
 * Tracks real-time provider latency, error rates, consecutive failures,
 * and maintains health statuses: 'healthy', 'degraded', 'unhealthy'.
 */

import pool from '../config/db.js';

class HealthTracker {
  providers: any;
  FAILURE_THRESHOLD: any;
  COOLDOWN_MS: any;
    constructor() {
        // In-memory provider health cache
        this.providers = new Map();
        this.FAILURE_THRESHOLD = 3; // Trip circuit after 3 consecutive failures
        this.COOLDOWN_MS = 60 * 1000; // 1 minute cooldown after circuit trips
    }

    /**
     * Get or initialize health record for a provider
     */
    getRecord(providerName: any) {
        if (!providerName) return null;
        const key = providerName.toLowerCase();
        if (!this.providers.has(key)) {
            this.providers.set(key, {
                provider: key,
                status: 'healthy',
                latencyMs: 1000,
                successCount: 0,
                errorCount: 0,
                consecutiveFailures: 0,
                lastChecked: Date.now(),
                lastError: null,
                circuitOpenUntil: 0
            });
        }
        return this.providers.get(key);
    }

    /**
     * Check if a provider is currently healthy/available
     */
    isHealthy(providerName: any) {
        const record = this.getRecord(providerName);
        if (!record) return false;

        const now = Date.now();
        // Check if circuit breaker is cooling down
        if (record.circuitOpenUntil > now) {
            return false;
        }

        return record.status !== 'unhealthy';
    }

    /**
     * Record a successful provider execution
     */
    async recordSuccess(providerName: any, latencyMs = 1000) {
        const record = this.getRecord(providerName);
        if (!record) return;

        record.successCount += 1;
        record.consecutiveFailures = 0;
        record.status = 'healthy';
        record.circuitOpenUntil = 0;
        // Exponential Moving Average for latency
        record.latencyMs = Math.round(record.latencyMs * 0.7 + latencyMs * 0.3);
        record.lastChecked = Date.now();

        // Async DB sync (non-blocking)
        this.syncToDb(record).catch(() => {});
    }

    /**
     * Record a failed provider execution
     */
    async recordFailure(providerName: any, error: any) {
        const record = this.getRecord(providerName);
        if (!record) return;

        record.errorCount += 1;
        record.consecutiveFailures += 1;
        record.lastError = error?.message || String(error);
        record.lastChecked = Date.now();

        if (record.consecutiveFailures >= this.FAILURE_THRESHOLD) {
            record.status = 'unhealthy';
            record.circuitOpenUntil = Date.now() + this.COOLDOWN_MS;
            console.warn(`⚠️ [CircuitBreaker] Provider ${providerName} tripped. Marked unhealthy for ${this.COOLDOWN_MS / 1000}s`);
        } else if (record.consecutiveFailures > 1) {
            record.status = 'degraded';
        }

        // Async DB sync (non-blocking)
        this.syncToDb(record).catch(() => {});
    }

    /**
     * Sync in-memory metrics to provider_health DB table
     */
    async syncToDb(record: any) {
        try {
            const total = record.successCount + record.errorCount;
            const errorRate = total > 0 ? (record.errorCount / total).toFixed(4) : 0;

            await pool.query(
                `INSERT INTO provider_health (provider, status, latency_ms, error_rate, success_count, error_count, consecutive_failures, last_checked_at, last_error)
                 VALUES ($1, $2, $3, $4, $5, $6, $7, NOW(), $8)
                 ON CONFLICT (provider) DO UPDATE SET
                    status = EXCLUDED.status,
                    latency_ms = EXCLUDED.latency_ms,
                    error_rate = EXCLUDED.error_rate,
                    success_count = EXCLUDED.success_count,
                    error_count = EXCLUDED.error_count,
                    consecutive_failures = EXCLUDED.consecutive_failures,
                    last_checked_at = NOW(),
                    last_error = EXCLUDED.last_error,
                    updated_at = NOW()`,
                [
                    record.provider,
                    record.status,
                    record.latencyMs,
                    errorRate,
                    record.successCount,
                    record.errorCount,
                    record.consecutiveFailures,
                    record.lastError
                ]
            );
        } catch {
            // Non-fatal if DB sync fails
        }
    }

    /**
     * Get all provider health metrics
     */
    getAllHealth() {
        const result: Record<string, any> = {};
        for (const [key, val] of this.providers.entries()) {
            result[key] = {
                provider: val.provider,
                status: val.status,
                latency: val.latencyMs,
                consecutiveFailures: val.consecutiveFailures,
                available: this.isHealthy(key)
            };
        }
        return result;
    }
}

export const providerHealth = new HealthTracker();
export default providerHealth;
