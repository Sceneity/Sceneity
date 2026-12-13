/**
 * Sceneity Flow Studio — Clipboard Manager
 * Supports multi-node copy, cut, and paste with internal wire preservation.
 */

import type { FlowEdge, FlowNode, FlowPosition } from '../types/nodeTypes';

interface ClipboardPayload {
    nodes: FlowNode[];
    edges: FlowEdge[];
    copiedAt: number;
}

let clipboardData: ClipboardPayload | null = null;

/**
 * Copies selected nodes and internal edges connecting them
 */
export const copyNodes = (selectedNodeIds: string[], nodes: FlowNode[], edges: FlowEdge[]): boolean => {
    if (!selectedNodeIds || selectedNodeIds.length === 0) return false;

    const selectedNodes = nodes.filter(n => selectedNodeIds.includes(n.id));
    if (selectedNodes.length === 0) return false;

    // Only copy edges whose source AND target are in the selected set
    const internalEdges = edges.filter(
        e => selectedNodeIds.includes(e.source) && selectedNodeIds.includes(e.target)
    );

    clipboardData = {
        nodes: JSON.parse(JSON.stringify(selectedNodes)),
        edges: JSON.parse(JSON.stringify(internalEdges)),
        copiedAt: Date.now()
    };

    return true;
};

/**
 * Checks if clipboard currently contains flow nodes
 */
export const hasClipboardData = (): boolean => {
    return Boolean(clipboardData && clipboardData.nodes && clipboardData.nodes.length > 0);
};

/**
 * Pastes nodes from clipboard with generated IDs and position offset
 */
export const pasteNodes = (targetPosition: FlowPosition | null = null): { nodes: FlowNode[]; edges: FlowEdge[] } | null => {
    if (!hasClipboardData() || !clipboardData) return null;

    const idMap = new Map<string, string>();
    const timestamp = Date.now();

    // Calculate bounding box of copied nodes to preserve relative layout
    let minX = Infinity;
    let minY = Infinity;
    clipboardData.nodes.forEach(n => {
        if (n.position.x < minX) minX = n.position.x;
        if (n.position.y < minY) minY = n.position.y;
    });

    const offset = targetPosition ? {
        x: targetPosition.x - minX,
        y: targetPosition.y - minY
    } : { x: 40, y: 40 };

    // Clone nodes with new IDs
    const newNodes = clipboardData.nodes.map((node, index) => {
        const newId = `node_${timestamp}_${index}_${Math.random().toString(36).substring(2, 6)}`;
        idMap.set(node.id, newId);

        const newPos = targetPosition ? {
            x: Math.round(targetPosition.x + (node.position.x - minX)),
            y: Math.round(targetPosition.y + (node.position.y - minY))
        } : {
            x: Math.round(node.position.x + offset.x),
            y: Math.round(node.position.y + offset.y)
        };

        return {
            ...JSON.parse(JSON.stringify(node)),
            id: newId,
            position: newPos,
            uiState: {
                ...(node.uiState || {}),
                selected: true
            }
        };
    });

    // Reconnect internal edges with new node IDs
    const newEdges: FlowEdge[] = clipboardData.edges.map((edge, index): FlowEdge | null => {
        const newSource = idMap.get(edge.source);
        const newTarget = idMap.get(edge.target);

        if (!newSource || !newTarget) return null;

        return {
            ...JSON.parse(JSON.stringify(edge)),
            id: `edge_${timestamp}_${index}_${Math.random().toString(36).substring(2, 6)}`,
            source: newSource,
            target: newTarget
        };
    }).filter((e): e is FlowEdge => e !== null);

    // If pasted without explicit targetPosition, increment internal offset for consecutive pastes
    if (!targetPosition) {
        clipboardData.nodes.forEach(n => {
            n.position.x += 40;
            n.position.y += 40;
        });
    }

    return { nodes: newNodes, edges: newEdges };
};
