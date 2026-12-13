import flowRunRepository from '../repositories/flowRunRepository.js';
import flowRepository from '../repositories/flowRepository.js';
import { executeFlowRun, setRunSignal, estimateFlowCost, NODE_DEFINITIONS } from '../services/flowExecutionService.js';
import { runFlowSchema, runSingleNodeSchema } from '../validations/flowValidation.js';
import { computeNodeExecutionHash, checkExecutionCache } from '../services/executionCache.js';
import { getCreditAvailability } from '../../../services/creditWalletService.js';
import { dispatchJob, QUEUE_NAMES } from '../../../workers/queues/queueManager.js';

export async function runFlow(req: any, res: any) {
    try {
        const userId = req.user?.id;
        const { id: flowId } = req.params;
        const validated = runFlowSchema.parse(req.body);

        const flow = await flowRepository.getFlowById(flowId, userId);
        if (!flow) {
            return res.status(404).json({ success: false, error: 'Flow not found' });
        }

        const estimatedCost = estimateFlowCost(flow.nodes || [], validated.targetNodeIds);

        // Check user credit balance upfront using wallet service
        if (req.user?.role !== 'admin' && estimatedCost > 0) {
            const availability = await getCreditAvailability(userId, 'flow');
            const userCredits = availability.available || 0;
            if (!availability.unlimited && userCredits < estimatedCost) {
                return res.status(402).json({
                    success: false,
                    error: `Insufficient credits. Required: ${estimatedCost}, Available: ${userCredits}`,
                    creditsNeeded: estimatedCost,
                    creditsAvailable: userCredits
                });
            }
        }

        // Create run record
        const run = await flowRunRepository.createRun({
            flowId,
            flowVersionId: null,
            userId,
            totalCredits: estimatedCost,
            variablesOverride: validated.variablesOverride
        });

        // Trigger execution via BullMQ queue, with resilient in-process fallback
        try {
            await dispatchJob(QUEUE_NAMES.FLOW, 'flow-run', {
                flowRunId: run.id,
                flowId,
                userId,
                user: req.user,
                variablesOverride: validated.variablesOverride,
                targetNodeIds: validated.targetNodeIds,
                forceBypassCache: validated.forceBypassCache
            });
        } catch (queueErr: any) {
            console.warn(`[FlowExecutionController] BullMQ dispatch failed, running in-process: ${queueErr.message}`);
            executeFlowRun({
                flowRunId: run.id,
                flowId,
                userId,
                user: req.user,
                variablesOverride: validated.variablesOverride,
                targetNodeIds: validated.targetNodeIds,
                forceBypassCache: validated.forceBypassCache
            }).catch(err => {
                console.error(`[FlowExecutionController] In-process run ${run.id} error:`, err);
            });
        }

        return res.status(202).json({
            success: true,
            runId: run.id,
            status: 'QUEUED',
            estimatedCredits: estimatedCost
        });
    } catch (err: any) {
        console.error('[FlowExecutionController] Run flow error:', err);
        return res.status(400).json({ success: false, error: err.message });
    }
}

export async function pauseFlow(req: any, res: any) {
    try {
        const { runId } = req.params;
        const success = setRunSignal(runId, 'PAUSED');
        if (!success) {
            return res.status(400).json({ success: false, error: 'Cannot pause run' });
        }
        return res.json({ success: true, message: 'Pause signal sent' });
    } catch (err: any) {
        return res.status(500).json({ success: false, error: err.message });
    }
}

export async function resumeFlow(req: any, res: any) {
    try {
        const { runId } = req.params;
        const success = setRunSignal(runId, 'RUNNING');
        if (!success) {
            return res.status(400).json({ success: false, error: 'Cannot resume run' });
        }
        return res.json({ success: true, message: 'Resume signal sent' });
    } catch (err: any) {
        return res.status(500).json({ success: false, error: err.message });
    }
}

export async function cancelFlow(req: any, res: any) {
    try {
        const { runId } = req.params;
        const success = setRunSignal(runId, 'CANCELLED');
        if (!success) {
            return res.status(400).json({ success: false, error: 'Cannot cancel run' });
        }
        await flowRunRepository.updateRunStatus(runId, 'CANCELLED');
        return res.json({ success: true, message: 'Run cancelled' });
    } catch (err: any) {
        return res.status(500).json({ success: false, error: err.message });
    }
}

export async function runSingleNode(req: any, res: any) {
    try {
        const userId = req.user?.id;
        const validated = runSingleNodeSchema.parse(req.body);
        const { node, resolvedInputs, variables } = validated;

        const def = NODE_DEFINITIONS[node.type];
        if (!def) {
            return res.status(400).json({ success: false, error: `Unsupported node type: ${node.type}` });
        }

        // Check cache
        const execHash = computeNodeExecutionHash(node.type, node.config, resolvedInputs, node.config?.provider, node.config?.model);
        const cached = await checkExecutionCache(execHash);
        if (cached) {
            return res.json({
                success: true,
                outputs: cached.outputs,
                isCached: true,
                creditsUsed: 0
            });
        }

        const outputs = await def.execute({
            node,
            config: node.config || {},
            inputs: resolvedInputs,
            user: req.user,
            variables
        });

        const cost = def.estimateCost ? def.estimateCost({ config: node.config || {}, inputs: resolvedInputs }) : 0;
        return res.json({
            success: true,
            outputs,
            isCached: false,
            creditsUsed: cost
        });
    } catch (err: any) {
        console.error('[FlowExecutionController] Run single node error:', err);
        return res.status(500).json({ success: false, error: err.message });
    }
}

export async function getRunStatus(req: any, res: any) {
    try {
        const userId = req.user?.id;
        const { runId } = req.params;
        const run = await flowRunRepository.getRunById(runId, userId);
        if (!run) {
            return res.status(404).json({ success: false, error: 'Run not found' });
        }
        const nodeRuns = await flowRunRepository.getNodeRunsForRun(runId);
        return res.json({ success: true, run, nodeRuns });
    } catch (err: any) {
        console.error('[FlowExecutionController] Get run status error:', err);
        return res.status(500).json({ success: false, error: err.message });
    }
}

export async function listFlowRuns(req: any, res: any) {
    try {
        const userId = req.user?.id;
        const { id: flowId } = req.params;
        const runs = await flowRunRepository.listRunsForFlow(flowId, userId);
        return res.json({ success: true, runs });
    } catch (err: any) {
        console.error('[FlowExecutionController] List runs error:', err);
        return res.status(500).json({ success: false, error: err.message });
    }
}
