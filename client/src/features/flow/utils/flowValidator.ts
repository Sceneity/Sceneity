import { arePortsCompatible } from '../engine/connections';
import { NODE_REGISTRY, type FlowEdge, type FlowNode } from '../types/nodeTypes';

export interface FlowValidationResult {
    isValid: boolean;
    errors: string[];
    warnings: string[];
}

/**
 * Validates complete workflow graph before saving or execution.
 */
export function validateFlow(nodes: FlowNode[] = [], edges: FlowEdge[] = []): FlowValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];

    if (!Array.isArray(nodes) || nodes.length === 0) {
        return {
            isValid: false,
            errors: ['Workflow is empty. Add at least one node.'],
            warnings
        };
    }

    const nodeMap = new Map<string, FlowNode>(nodes.map(n => [n.id, n]));
    const inDegrees = new Map<string, number>();
    const adj = new Map<string, string[]>();

    nodes.forEach(n => {
        inDegrees.set(n.id, 0);
        adj.set(n.id, []);
    });

    // 1. Validate Edge Connections & Port Types
    edges.forEach(e => {
        const sourceNode = nodeMap.get(e.source);
        const targetNode = nodeMap.get(e.target);

        if (!sourceNode || !targetNode) {
            errors.push(`Broken connection between missing nodes: ${e.source} -> ${e.target}`);
            return;
        }

        if (e.sourceType && e.targetType && !arePortsCompatible(e.sourceType, e.targetType)) {
            warnings.push(`Type mismatch on connection: [${sourceNode.title || sourceNode.type}] (${e.sourceType}) -> [${targetNode.title || targetNode.type}] (${e.targetType})`);
        }

        adj.get(e.source)?.push(e.target);
        inDegrees.set(e.target, (inDegrees.get(e.target) || 0) + 1);
    });

    // 2. Cycle Detection (Kahn's Topological Algorithm)
    const queue: string[] = [];
    inDegrees.forEach((deg, id) => {
        if (deg === 0) queue.push(id);
    });

    let visitedCount = 0;
    while (queue.length > 0) {
        const curr = queue.shift()!;
        visitedCount++;

        const neighbors = adj.get(curr) || [];
        for (const neighbor of neighbors) {
            const nextDeg = (inDegrees.get(neighbor) ?? 0) - 1;
            inDegrees.set(neighbor, nextDeg);
            if (nextDeg === 0) {
                queue.push(neighbor);
            }
        }
    }

    if (visitedCount !== nodes.length) {
        errors.push('Circular loop detected in workflow! Flow must be a directed acyclic graph (DAG).');
    }

    // 3. Node Configuration Completeness Checks
    nodes.forEach(n => {
        const def = NODE_REGISTRY[n.type];
        if (!def) {
            warnings.push(`Unrecognized node type: ${n.type} (Node: ${n.title || n.id})`);
            return;
        }

        if (n.type === 'input.text' && (!n.config?.text || !n.config.text.trim())) {
            warnings.push(`Input text node "${n.title}" has an empty prompt string.`);
        }

        if (n.type === 'input.image' && !n.config?.url) {
            warnings.push(`Image input node "${n.title}" has no image selected or URL.`);
        }
    });

    return {
        isValid: errors.length === 0,
        errors,
        warnings
    };
}

export default validateFlow;
