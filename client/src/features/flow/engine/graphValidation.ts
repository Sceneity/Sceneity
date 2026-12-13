/**
 * Sceneity Flow Studio — Client-Side Graph Validation
 * Fast DFS cycle detection and connection integrity checks.
 */

import type { FlowEdge, FlowNode } from '../types/nodeTypes';

export interface ConnectionValidationResult {
    valid: boolean;
    reason?: string;
}

/**
 * Checks if adding an edge from sourceId to targetId would introduce a cycle
 */
export const wouldCreateCycle = (sourceId: string, targetId: string, edges: FlowEdge[]): boolean => {
    if (sourceId === targetId) return true;

    // Fast DFS: can targetId reach sourceId?
    const visited = new Set<string>();
    const stack: string[] = [targetId];

    while (stack.length > 0) {
        const current = stack.pop();
        if (!current) continue;
        if (current === sourceId) return true;

        if (!visited.has(current)) {
            visited.add(current);
            const outgoingEdges = edges.filter(e => e.source === current);
            for (const edge of outgoingEdges) {
                if (!visited.has(edge.target)) {
                    stack.push(edge.target);
                }
            }
        }
    }

    return false;
};

/**
 * Validates whether a proposed edge can be created
 */
export const validateConnection = (
    sourceNode: FlowNode | null | undefined,
    sourceHandle: string,
    targetNode: FlowNode | null | undefined,
    targetHandle: string,
    edges: FlowEdge[]
): ConnectionValidationResult => {
    if (!sourceNode || !targetNode) {
        return { valid: false, reason: 'Invalid node references' };
    }

    if (sourceNode.id === targetNode.id) {
        return { valid: false, reason: 'Cannot connect a node to itself' };
    }

    // Check for existing identical connection
    const alreadyConnected = edges.some(
        e => e.source === sourceNode.id && e.target === targetNode.id &&
             e.sourceHandle === sourceHandle && e.targetHandle === targetHandle
    );
    if (alreadyConnected) {
        return { valid: false, reason: 'Connection already exists' };
    }

    // Check cycle
    if (wouldCreateCycle(sourceNode.id, targetNode.id, edges)) {
        return { valid: false, reason: 'Cannot create cycle (DAG must remain acyclic)' };
    }

    return { valid: true };
};
