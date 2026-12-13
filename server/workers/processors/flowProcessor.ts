import { executeFlowRun } from '../../features/flow/services/flowExecutionService.js';

export async function processFlowJob(job: any) {
    const { flowRunId, flowId, userId, user, variablesOverride, targetNodeIds, forceBypassCache } = job.data;
    console.log(`⚡ [FlowProcessor] Starting BullMQ Flow execution for run: ${flowRunId} (Flow: ${flowId})`);

    return await executeFlowRun({
        flowRunId,
        flowId,
        userId,
        user,
        variablesOverride,
        targetNodeIds,
        forceBypassCache
    });
}
