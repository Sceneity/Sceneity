import pool from '../../../config/db.js';
import flowRepository from '../repositories/flowRepository.js';

export class FlowVersionService {
    /**
     * Compares two versions of a workflow and calculates graph diff.
     */
    async compareVersions(flowId: any, v1Num: any, v2Num: any, userId: any) {
        const v1 = await flowRepository.getFlowVersionDetails(flowId, v1Num, userId);
        const v2 = await flowRepository.getFlowVersionDetails(flowId, v2Num, userId);

        if (!v1 || !v2) {
            throw new Error('One or both versions not found');
        }

        const v1Nodes = Array.isArray(v1.nodes) ? v1.nodes : [];
        const v2Nodes = Array.isArray(v2.nodes) ? v2.nodes : [];
        const v1Edges = Array.isArray(v1.edges) ? v1.edges : [];
        const v2Edges = Array.isArray(v2.edges) ? v2.edges : [];

        const v1NodeIds = new Set(v1Nodes.map((n: any) => n.id));
        const v2NodeIds = new Set(v2Nodes.map((n: any) => n.id));

        const addedNodes = v2Nodes.filter((n: any) => !v1NodeIds.has(n.id));
        const removedNodes = v1Nodes.filter((n: any) => !v2NodeIds.has(n.id));
        const retainedNodes = v2Nodes.filter((n: any) => v1NodeIds.has(n.id));

        const modifiedNodes: any[] = [];
        const v1Map = new Map<any, any>(v1Nodes.map((n: any) => [n.id, n]));
        for (const n2 of retainedNodes) {
            const n1 = v1Map.get(n2.id);
            if (JSON.stringify(n1.config) !== JSON.stringify(n2.config)) {
                modifiedNodes.push({ id: n2.id, title: n2.title, type: n2.type, oldConfig: n1.config, newConfig: n2.config });
            }
        }

        return {
            flowId,
            baseVersion: v1Num,
            targetVersion: v2Num,
            diff: {
                addedNodeCount: addedNodes.length,
                removedNodeCount: removedNodes.length,
                modifiedNodeCount: modifiedNodes.length,
                addedNodes,
                removedNodes,
                modifiedNodes,
                oldEdgeCount: v1Edges.length,
                newEdgeCount: v2Edges.length
            }
        };
    }
}

export const flowVersionService = new FlowVersionService();
export default flowVersionService;
