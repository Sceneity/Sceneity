import pool from '../../../config/db.js';
import { executeFlowRun } from './flowExecutionService.js';
import { FlowRepository } from '../repositories/flowRepository.js';

const flowRepo = new FlowRepository();

// ─── In-Memory Rate Limiter for Inbound Webhooks ───
const webhookRateLimits = new Map();
const WEBHOOK_RATE_LIMIT_MAX = 10; // max triggers per window
const WEBHOOK_RATE_LIMIT_WINDOW_MS = 60_000; // 1 minute

function checkWebhookRateLimit(flowId: any) {
    const now = Date.now();
    let entry = webhookRateLimits.get(flowId);
    if (!entry || now > entry.resetAt) {
        entry = { count: 0, resetAt: now + WEBHOOK_RATE_LIMIT_WINDOW_MS };
        webhookRateLimits.set(flowId, entry);
    }
    entry.count++;
    if (entry.count > WEBHOOK_RATE_LIMIT_MAX) {
        const retryAfter = Math.ceil((entry.resetAt - now) / 1000);
        const err: any = new Error(`Rate limit exceeded: max ${WEBHOOK_RATE_LIMIT_MAX} webhook triggers per minute. Retry in ${retryAfter}s.`);
        err.status = 429;
        throw err;
    }
}

// ─── Helper: sleep for retry backoff ───
const sleep = (ms: any) => new Promise(r => setTimeout(r, ms));

export class FlowWebhookService {
    /**
     * Handles inbound webhooks to trigger a workflow run.
     */
    async handleInboundWebhook({ flowId, secret, payload = {}, headers = {} }: any) {
        // Rate limit check — max 10 triggers/minute per flow
        checkWebhookRateLimit(flowId);

        // 1. Fetch flow
        const flow = await flowRepo.getFlowById(flowId);
        if (!flow) {
            throw new Error('Flow not found');
        }

        const metadata = flow.metadata || {};

        // 2. Validate webhook secret if configured on the flow
        if (metadata.webhookSecret) {
            const providedSecret = secret || headers['x-flow-secret'] || headers['authorization']?.replace('Bearer ', '');
            if (providedSecret !== metadata.webhookSecret) {
                const err: any = new Error('Unauthorized webhook: invalid secret');
                err.status = 401;
                throw err;
            }
        }

        const userId = flow.user_id;

        // 2b. Fetch user record so executors and credit checks have proper context
        let user = null;
        try {
            const userRes = await pool.query('SELECT id, email, name, role FROM users WHERE id = $1', [userId]);
            user = userRes.rows[0] || null;
        } catch (userErr: any) {
            console.warn('[FlowWebhook] Could not fetch user for webhook execution:', userErr.message);
        }

        // 3. Create a new flow_run record
        const runRes = await pool.query(
            `INSERT INTO flow_runs (flow_id, flow_version_id, user_id, status, variables_snapshot, node_states, created_at)
             VALUES ($1, (SELECT id FROM flow_versions WHERE flow_id = $1 AND version = $2 LIMIT 1), $3, 'QUEUED', $4, '{}'::jsonb, NOW())
             RETURNING id`,
            [flowId, flow.current_version, userId, JSON.stringify(payload)]
        );

        const flowRunId = runRes.rows[0].id;

        // 4. Trigger execution (asynchronously or in background)
        executeFlowRun({
            flowRunId,
            flowId,
            userId,
            user,
            variablesOverride: payload,
            forceBypassCache: true
        }).catch(err => {
            console.error(`[FlowWebhook] Background execution failed for run ${flowRunId}:`, err);
        });

        return {
            success: true,
            flowRunId,
            flowId,
            status: 'QUEUED',
            message: 'Webhook received. Workflow execution queued successfully.'
        };
    }

    /**
     * Dispatches outbound webhook event when a flow execution finishes.
     * Retries up to 3 times with exponential backoff (1s, 3s, 9s).
     */
    async dispatchOutboundWebhook({ flowId, flowRunId, status, totalCredits, nodeStates }: any) {
        try {
            const flow = await flowRepo.getFlowById(flowId);
            if (!flow) return;

            const metadata = flow.metadata || {};
            const webhookUrl = metadata.outboundWebhookUrl || metadata.webhookUrl;
            if (!webhookUrl) return;

            console.log(`[FlowWebhook] Dispatching outbound webhook to ${webhookUrl} for flow ${flowId} (Run: ${flowRunId})`);

            const eventPayload = {
                event: `flow.run.${status.toLowerCase()}`,
                flowId,
                flowName: flow.name,
                flowRunId,
                status,
                totalCredits,
                nodeStates,
                timestamp: new Date().toISOString()
            };

            const MAX_RETRIES = 3;
            const BACKOFF_BASE_MS = 1000;

            for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
                try {
                    const response = await fetch(webhookUrl, {
                        method: 'POST',
                        headers: {
                            'Content-Type': 'application/json',
                            'User-Agent': 'Sceneity-Flow-Webhook/1.0',
                            'X-Flow-Id': flowId,
                            'X-Flow-Run-Id': flowRunId,
                            'X-Webhook-Attempt': String(attempt)
                        },
                        body: JSON.stringify(eventPayload),
                        signal: AbortSignal.timeout(10000)
                    });

                    if (response.ok) {
                        console.log(`[FlowWebhook] Outbound webhook delivered successfully on attempt ${attempt} (status: ${response.status})`);
                        return;
                    }

                    // Non-retryable client errors (4xx except 429)
                    if (response.status >= 400 && response.status < 500 && response.status !== 429) {
                        console.warn(`[FlowWebhook] Outbound webhook target responded with ${response.status} — not retrying.`);
                        return;
                    }

                    console.warn(`[FlowWebhook] Attempt ${attempt}/${MAX_RETRIES}: target responded with status ${response.status}`);
                } catch (fetchErr: any) {
                    console.warn(`[FlowWebhook] Attempt ${attempt}/${MAX_RETRIES} failed:`, fetchErr.message);
                }

                // Exponential backoff before retry
                if (attempt < MAX_RETRIES) {
                    const backoffMs = BACKOFF_BASE_MS * Math.pow(3, attempt - 1);
                    await sleep(backoffMs);
                }
            }

            console.error(`[FlowWebhook] All ${MAX_RETRIES} outbound webhook attempts failed for run ${flowRunId}`);
        } catch (err: any) {
            console.warn(`[FlowWebhook] Failed to dispatch outbound webhook:`, err.message);
        }
    }
}

export const flowWebhookService = new FlowWebhookService();
export default flowWebhookService;
