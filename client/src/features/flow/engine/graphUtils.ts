/**
 * Sceneity Flow Studio — Graph Engine Utilities
 * Mathematical layouts, grid snapping, alignment, and graph traversals.
 */

import { FLOW_GRID } from '../constants/flowConstants';
import type { FlowEdge, FlowNode, FlowPosition } from '../types/nodeTypes';

export type NodeAlignment = 'left' | 'right' | 'top' | 'bottom' | 'center-h' | 'center-v';
export type DistributeDirection = 'horizontal' | 'vertical';

/**
 * Snaps a 2D coordinate to the canvas grid
 */
export const snapToGrid = (pos: FlowPosition | null | undefined, gridSize: number = FLOW_GRID.SIZE): FlowPosition => {
    if (!pos) return { x: 0, y: 0 };
    return {
        x: Math.round(pos.x / gridSize) * gridSize,
        y: Math.round(pos.y / gridSize) * gridSize
    };
};

/**
 * Finds all immediate upstream nodes connecting into targetNodeId
 */
export const getUpstreamNodes = (targetNodeId: string, edges: FlowEdge[]): string[] => {
    return edges
        .filter(e => e.target === targetNodeId)
        .map(e => e.source);
};

/**
 * Finds all immediate downstream nodes targetted by sourceNodeId
 */
export const getDownstreamNodes = (sourceNodeId: string, edges: FlowEdge[]): string[] => {
    return edges
        .filter(e => e.source === sourceNodeId)
        .map(e => e.target);
};

/**
 * Automatically lays out graph nodes into clean hierarchical columns based on topological waves
 */
export const autoLayout = (nodes: FlowNode[], edges: FlowEdge[]): FlowNode[] => {
    if (!nodes || nodes.length === 0) return [];

    const inDegree = new Map<string, number>();
    const adjList = new Map<string, string[]>();

    nodes.forEach(n => {
        inDegree.set(n.id, 0);
        adjList.set(n.id, []);
    });

    edges.forEach(e => {
        if (inDegree.has(e.target)) {
            inDegree.set(e.target, (inDegree.get(e.target) ?? 0) + 1);
        }
        if (adjList.has(e.source)) {
            adjList.get(e.source)!.push(e.target);
        }
    });

    // Compute waves using Kahn's algorithm
    const waves: string[][] = [];
    let currentWave: string[] = [];

    inDegree.forEach((deg, id) => {
        if (deg === 0) currentWave.push(id);
    });

    const tempInDegree = new Map<string, number>(inDegree);
    const visited = new Set<string>();

    while (currentWave.length > 0) {
        waves.push(currentWave);
        currentWave.forEach(id => visited.add(id));

        const nextWave: string[] = [];
        currentWave.forEach(id => {
            const neighbors = adjList.get(id) || [];
            neighbors.forEach(neighbor => {
                const nextDeg = (tempInDegree.get(neighbor) ?? 0) - 1;
                tempInDegree.set(neighbor, nextDeg);
                if (nextDeg === 0 && !visited.has(neighbor)) {
                    nextWave.push(neighbor);
                }
            });
        });
        currentWave = nextWave;
    }

    // Place any remaining nodes (cycles or disconnected nodes) into final wave
    const remaining = nodes.filter(n => !visited.has(n.id)).map(n => n.id);
    if (remaining.length > 0) {
        waves.push(remaining);
    }

    const NODE_WIDTH = 340;
    const HORIZONTAL_GAP = 140;
    const VERTICAL_GAP = 40;
    const ESTIMATED_NODE_HEIGHT = 280;

    const positionedNodes: FlowNode[] = [];
    const nodeMap = new Map<string, FlowNode>(nodes.map(n => [n.id, n]));

    waves.forEach((wave, waveIdx) => {
        const waveX = 100 + waveIdx * (NODE_WIDTH + HORIZONTAL_GAP);
        const totalHeight = wave.length * ESTIMATED_NODE_HEIGHT + (wave.length - 1) * VERTICAL_GAP;
        const startY = Math.max(80, 400 - totalHeight / 2);

        wave.forEach((nodeId, rowIdx) => {
            const node = nodeMap.get(nodeId);
            if (!node) return;

            const waveY = startY + rowIdx * (ESTIMATED_NODE_HEIGHT + VERTICAL_GAP);
            positionedNodes.push({
                ...node,
                position: snapToGrid({ x: waveX, y: waveY })
            });
        });
    });

    return positionedNodes;
};

/**
 * Aligns selected nodes along a common axis
 */
export const alignNodes = (selectedNodeIds: string[], alignment: NodeAlignment, nodes: FlowNode[]): FlowNode[] => {
    if (!selectedNodeIds || selectedNodeIds.length < 2) return nodes;

    const targets = nodes.filter(n => selectedNodeIds.includes(n.id));
    if (targets.length < 2) return nodes;

    let targetVal = 0;
    switch (alignment) {
        case 'left':
            targetVal = Math.min(...targets.map(n => n.position.x));
            return nodes.map(n => selectedNodeIds.includes(n.id) ? { ...n, position: { ...n.position, x: targetVal } } : n);
        case 'right':
            targetVal = Math.max(...targets.map(n => n.position.x));
            return nodes.map(n => selectedNodeIds.includes(n.id) ? { ...n, position: { ...n.position, x: targetVal } } : n);
        case 'top':
            targetVal = Math.min(...targets.map(n => n.position.y));
            return nodes.map(n => selectedNodeIds.includes(n.id) ? { ...n, position: { ...n.position, y: targetVal } } : n);
        case 'bottom':
            targetVal = Math.max(...targets.map(n => n.position.y));
            return nodes.map(n => selectedNodeIds.includes(n.id) ? { ...n, position: { ...n.position, y: targetVal } } : n);
        case 'center-h': {
            const avgX = Math.round(targets.reduce((sum, n) => sum + n.position.x, 0) / targets.length);
            return nodes.map(n => selectedNodeIds.includes(n.id) ? { ...n, position: { ...n.position, x: avgX } } : n);
        }
        case 'center-v': {
            const avgY = Math.round(targets.reduce((sum, n) => sum + n.position.y, 0) / targets.length);
            return nodes.map(n => selectedNodeIds.includes(n.id) ? { ...n, position: { ...n.position, y: avgY } } : n);
        }
        default:
            return nodes;
    }
};

/**
 * Distributes selected nodes evenly along horizontal or vertical space
 */
export const distributeNodes = (selectedNodeIds: string[], direction: DistributeDirection, nodes: FlowNode[]): FlowNode[] => {
    if (!selectedNodeIds || selectedNodeIds.length < 3) return nodes;

    const targets = nodes.filter(n => selectedNodeIds.includes(n.id));
    if (targets.length < 3) return nodes;

    if (direction === 'horizontal') {
        const sorted = [...targets].sort((a, b) => a.position.x - b.position.x);
        const minX = sorted[0]!.position.x;
        const maxX = sorted[sorted.length - 1]!.position.x;
        const step = (maxX - minX) / (sorted.length - 1);

        const newPosMap = new Map<string, number>();
        sorted.forEach((n, idx) => {
            newPosMap.set(n.id, Math.round(minX + idx * step));
        });

        return nodes.map(n => newPosMap.has(n.id) ? { ...n, position: { ...n.position, x: newPosMap.get(n.id)! } } : n);
    } else {
        const sorted = [...targets].sort((a, b) => a.position.y - b.position.y);
        const minY = sorted[0]!.position.y;
        const maxY = sorted[sorted.length - 1]!.position.y;
        const step = (maxY - minY) / (sorted.length - 1);

        const newPosMap = new Map<string, number>();
        sorted.forEach((n, idx) => {
            newPosMap.set(n.id, Math.round(minY + idx * step));
        });

        return nodes.map(n => newPosMap.has(n.id) ? { ...n, position: { ...n.position, y: newPosMap.get(n.id)! } } : n);
    }
};
