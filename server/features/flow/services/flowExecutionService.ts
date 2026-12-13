import pool from '../../../config/db.js';
import { calculateTaskCredits } from '../../../config/credits.js';
import generationService from '../../generation/service.js';
import { reserveGenerationCredits, commitGenerationCredits, releaseGenerationCredits } from '../../../services/generationBillingService.js';
import { validateAndSortDAG, interpolateVariables } from './dagEngine.js';
import { computeNodeExecutionHash, checkExecutionCache } from './executionCache.js';
import { recordAssetRelation } from './lineageService.js';
import { getIo } from '../../../socket/index.js';
import { NODE_REGISTRY, getExecutor } from '../executors/registry.js';
import flowWebhookService from './flowWebhookService.js';

// In-memory map for active cancellation and pause signals
const activeRunSignals = new Map(); // runId -> 'RUNNING' | 'PAUSED' | 'CANCELLED'

export const NODE_DEFINITIONS: Record<string, any> = NODE_REGISTRY;

/**
 * Calculates estimated credit cost for a workflow DAG
 */
export function estimateFlowCost(nodes: any[] = [], targetNodeIds: any = null) {
    let total = 0;
    const targetSet = targetNodeIds ? new Set(targetNodeIds) : null;

    for (const node of nodes) {
        if (targetSet && !targetSet.has(node.id)) continue;
        const def = NODE_DEFINITIONS[node.type];
        if (def && typeof def.estimateCost === 'function') {
            total += def.estimateCost({ config: node.config || {}, inputs: node.inputs || {} });
        }
    }
    return total;
}

/**
 * Executes a full Flow workflow run with wave-based scheduling and fault tolerance
 */
export async function executeFlowRun({ flowRunId, flowId, userId, user, variablesOverride = {}, targetNodeIds = null, forceBypassCache = false }: any) {
    const io = getIo();
    const emitToUser = (event: any, data: any) => {
        if (io) io.to(`user_${userId}`).emit(event, { flowRunId, flowId, ...data });
    };

    activeRunSignals.set(flowRunId, 'RUNNING');

    let reservationTransactionId: any = null;
    let actualCreditsUsed = 0;
    const nodeOutputs = new Map();
    const nodeStates: Record<string, any> = {};

    try {
        // 1. Fetch flow data
        const flowQuery = 'SELECT * FROM flows WHERE id = $1';
        const flowRes = await pool.query(flowQuery, [flowId]);
        if (flowRes.rows.length === 0) throw new Error('Flow not found');

        const flow = flowRes.rows[0];
        const nodes = flow.nodes || [];
        const edges = flow.edges || [];

        // 2. Validate DAG
        const dagResult: any = validateAndSortDAG(nodes, edges, targetNodeIds);
        if (!dagResult.valid) {
            throw new Error(dagResult.error);
        }

        // 3. Merged runtime variables
        const mergedVariables = {
            ...(flow.variables || {}),
            ...variablesOverride,
            runtime: {
                userId,
                timestamp: new Date().toISOString(),
                flowName: flow.name
            }
        };

        // 4. Estimate cost & reserve credits upfront
        const estimatedCredits = estimateFlowCost(nodes, targetNodeIds);
        if (estimatedCredits > 0 && user?.role !== 'admin') {
            const reservation = await reserveGenerationCredits({
                userId,
                amount: estimatedCredits,
                reason: `flow_run:${flowId}`,
                service: 'flow',
                operationId: flowRunId,
                metadata: { flowId, estimatedCredits }
            });
            if (!reservation.success) {
                const err: any = new Error(reservation.error || 'Insufficient credits for workflow execution');
                err.status = 402;
                throw err;
            }
            reservationTransactionId = reservation.transactionId;
        }

        // 5. Update flow_run status to RUNNING
        await pool.query(
            `UPDATE flow_runs SET status = 'RUNNING', total_credits = $1, credits_reserved = $1, started_at = NOW() WHERE id = $2`,
            [estimatedCredits, flowRunId]
        );
        emitToUser('flow:run_started', { status: 'RUNNING', wavesCount: dagResult.executionWaves.length });

        // Initialize node states
        dagResult.flatOrder.forEach((nid: any) => {
            nodeStates[nid] = { status: 'WAITING', progress: 0 };
        });

        let hasFatalFailure = false;

        // 6. Execute DAG in parallel waves with Promise.allSettled
        for (let waveIdx = 0; waveIdx < dagResult.executionWaves.length; waveIdx++) {
            const wave = dagResult.executionWaves[waveIdx];

            // Check if run was cancelled or paused
            const currentSignal = activeRunSignals.get(flowRunId);
            if (currentSignal === 'CANCELLED') {
                await pool.query(`UPDATE flow_runs SET status = 'CANCELLED' WHERE id = $1`, [flowRunId]);
                emitToUser('flow:run_cancelled', { status: 'CANCELLED' });
                if (reservationTransactionId) {
                    await releaseGenerationCredits(reservationTransactionId).catch(() => {});
                }
                return { status: 'CANCELLED', nodeStates };
            }

            if (currentSignal === 'PAUSED') {
                await pool.query(`UPDATE flow_runs SET status = 'PAUSED', node_states = $1 WHERE id = $2`, [JSON.stringify(nodeStates), flowRunId]);
                emitToUser('flow:run_paused', { status: 'PAUSED', waveIdx });
                return { status: 'PAUSED', nodeStates };
            }

            if (hasFatalFailure) {
                // Skip subsequent nodes whose upstream dependencies failed
                wave.forEach((nid: any) => {
                    if (!nodeStates[nid] || nodeStates[nid].status === 'WAITING') {
                        nodeStates[nid] = { status: 'SKIPPED', error: 'Upstream dependency failed', progress: 0 };
                        emitToUser('flow:node_skipped', { nodeId: nid, reason: 'Upstream dependency failed' });
                    }
                });
                continue;
            }

            // Execute nodes in current wave concurrently
            const wavePromises = wave.map(async (nodeId: any) => {
                const node = dagResult.nodeMap.get(nodeId);
                const def = NODE_DEFINITIONS[node.type];
                if (!def) {
                    throw new Error(`Unrecognized node type: "${node.type}" on node "${node.id}"`);
                }

                // Check for cancelled signal
                if (activeRunSignals.get(flowRunId) === 'CANCELLED') {
                    nodeStates[nodeId] = { status: 'CANCELLED', progress: 0 };
                    return;
                }

                // Resolve inputs from upstream connected edges
                const resolvedInputs = { ...(node.inputs || {}) };
                const inEdges = dagResult.incomingEdges.get(nodeId) || [];
                let hasMissingUpstream = false;

                for (const edge of inEdges) {
                    const sourceState = nodeStates[edge.source];
                    if (sourceState?.status === 'FAILED' || sourceState?.status === 'SKIPPED') {
                        hasMissingUpstream = true;
                        break;
                    }
                    const sourceOuts = nodeOutputs.get(edge.source) || {};
                    if (edge.sourceHandle && sourceOuts[edge.sourceHandle] !== undefined) {
                        resolvedInputs[edge.targetHandle] = sourceOuts[edge.sourceHandle];
                    }
                }

                if (hasMissingUpstream) {
                    nodeStates[nodeId] = { status: 'SKIPPED', error: 'Upstream input failed', progress: 0 };
                    emitToUser('flow:node_skipped', { nodeId, reason: 'Upstream input failed' });
                    return;
                }

                const startTime = Date.now();
                nodeStates[nodeId] = { status: 'RUNNING', progress: 10, startedAt: new Date().toISOString() };
                emitToUser('flow:node_started', { nodeId, nodeType: node.type });

                // Check execution cache
                const execHash = computeNodeExecutionHash(node.type, node.config, resolvedInputs, node.config?.provider, node.config?.model);
                if (!forceBypassCache) {
                    const cached = await checkExecutionCache(execHash);
                    if (cached) {
                        nodeOutputs.set(nodeId, cached.outputs);
                        nodeStates[nodeId] = {
                            status: 'COMPLETED',
                            progress: 100,
                            outputs: cached.outputs,
                            isCached: true,
                            durationMs: Date.now() - startTime,
                            completedAt: new Date().toISOString()
                        };
                        emitToUser('flow:node_completed', { nodeId, outputs: cached.outputs, isCached: true });
                        return;
                    }
                }

                emitToUser('flow:node_progress', { nodeId, progress: 30 });

                // Execute node handler with skipBilling and contextual variables
                const outputs = await def.execute({
                    node,
                    config: node.config || {},
                    inputs: resolvedInputs,
                    user: { ...user, skipBilling: true },
                    variables: {
                        ...mergedVariables,
                        nodes: Object.fromEntries(nodeOutputs),
                        runtime: {
                            flowId,
                            flowRunId,
                            timestamp: Date.now()
                        }
                    }
                });

                emitToUser('flow:node_progress', { nodeId, progress: 90 });

                const nodeCost = def.estimateCost ? def.estimateCost({ config: node.config || {}, inputs: resolvedInputs }) : 0;
                actualCreditsUsed += nodeCost;
                const durationMs = Date.now() - startTime;

                // Record node run in database
                await pool.query(
                    `INSERT INTO flow_node_runs (flow_run_id, node_id, node_type, status, execution_hash, inputs, outputs, config, credits_used, is_cached, started_at, completed_at)
                     VALUES ($1, $2, $3, 'COMPLETED', $4, $5, $6, $7, $8, false, NOW(), NOW())`,
                    [flowRunId, nodeId, node.type, execHash, JSON.stringify(resolvedInputs), JSON.stringify(outputs), JSON.stringify(node.config || {}), nodeCost]
                );

                // Record lineage if outputs contain assetId and inputs contain parent assetId
                if (outputs.assetId) {
                    const parentAssetId = resolvedInputs.assetId || null;
                    await recordAssetRelation({
                        assetId: outputs.assetId,
                        parentAssetId,
                        flowRunId,
                        sourceNodeId: nodeId,
                        relationType: node.type.includes('video') ? 'video_from_image' : 'derived'
                    });
                }

                nodeOutputs.set(nodeId, outputs);
                nodeStates[nodeId] = {
                    status: 'COMPLETED',
                    progress: 100,
                    outputs,
                    creditsUsed: nodeCost,
                    durationMs,
                    completedAt: new Date().toISOString()
                };
                emitToUser('flow:node_completed', { nodeId, outputs, creditsUsed: nodeCost, durationMs });
            });

            // Wait for all nodes in wave to settle
            const waveResults = await Promise.allSettled(wavePromises);
            for (let i = 0; i < waveResults.length; i++) {
                const res: any = waveResults[i];
                const nodeId = wave[i];
                if (res?.status === 'rejected') {
                    hasFatalFailure = true;
                    nodeStates[nodeId] = {
                        status: 'FAILED',
                        progress: 0,
                        error: res.reason?.message || 'Execution error',
                        failedAt: new Date().toISOString()
                    };
                    emitToUser('flow:node_failed', { nodeId, error: res.reason?.message || 'Execution error' });

                    const failedNode = dagResult.nodeMap.get(nodeId);
                    await pool.query(
                        `INSERT INTO flow_node_runs (flow_run_id, node_id, node_type, status, error, started_at, completed_at)
                         VALUES ($1, $2, $3, 'FAILED', $4, NOW(), NOW())`,
                        [flowRunId, nodeId, failedNode?.type || 'unknown', res.reason?.message || 'Execution error']
                    ).catch(() => {});
                }
            }
        }

        // 7. Settle credits — commit only the actual amount used (refund unused reservation)
        if (reservationTransactionId) {
            await commitGenerationCredits(reservationTransactionId, actualCreditsUsed);
        }

        const finalStatus = hasFatalFailure ? 'FAILED' : 'COMPLETED';

        // 8. Update flow_run record
        await pool.query(
            `UPDATE flow_runs SET status = $1, credits_settled = $2, node_states = $3, completed_at = NOW() WHERE id = $4`,
            [finalStatus, actualCreditsUsed, JSON.stringify(nodeStates), flowRunId]
        );

        if (finalStatus === 'COMPLETED') {
            emitToUser('flow:run_completed', {
                status: 'COMPLETED',
                totalCredits: actualCreditsUsed,
                nodeStates
            });
        } else {
            emitToUser('flow:run_failed', {
                status: 'FAILED',
                totalCredits: actualCreditsUsed,
                nodeStates,
                error: 'One or more workflow nodes encountered errors'
            });
        }

        // Dispatch outbound webhook if configured on workflow
        flowWebhookService.dispatchOutboundWebhook({
            flowId,
            flowRunId,
            status: finalStatus,
            totalCredits: actualCreditsUsed,
            nodeStates
        }).catch(() => {});

        activeRunSignals.delete(flowRunId);
        return { status: finalStatus, totalCredits: actualCreditsUsed, nodeStates };

    } catch (err: any) {
        console.error('[FlowExecutionService] Execution failed:', err);

        // Refund reserved credits
        if (reservationTransactionId) {
            await releaseGenerationCredits(reservationTransactionId).catch(() => {});
        }

        await pool.query(
            `UPDATE flow_runs SET status = 'FAILED', error = $1, completed_at = NOW() WHERE id = $2`,
            [err.message, flowRunId]
        ).catch(() => {});

        emitToUser('flow:run_failed', { status: 'FAILED', error: err.message });

        // Dispatch outbound failure webhook
        flowWebhookService.dispatchOutboundWebhook({
            flowId,
            flowRunId,
            status: 'FAILED',
            totalCredits: 0,
            nodeStates: {}
        }).catch(() => {});

        activeRunSignals.delete(flowRunId);
        throw err;
    }
}

/**
 * Signals an active flow run to cancel or pause
 */
export function setRunSignal(flowRunId: any, signal: any) {
    if (['PAUSED', 'CANCELLED', 'RUNNING'].includes(signal)) {
        activeRunSignals.set(flowRunId, signal);
        return true;
    }
    return false;
}
