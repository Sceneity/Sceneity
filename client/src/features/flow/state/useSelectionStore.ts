import { create } from 'zustand';
import type { FlowNode, FlowViewport } from '../types/nodeTypes';

export interface MarqueeState {
    isActive: boolean;
    startX: number;
    startY: number;
    currentX: number;
    currentY: number;
}

export interface SelectionStoreState {
    selectedNodeIds: string[];
    selectedEdgeId: string | null;
    marquee: MarqueeState;

    selectNode: (nodeId: string, isMulti?: boolean) => void;
    toggleNodeSelection: (nodeId: string) => void;
    setSelectedNodes: (nodeIds: string[]) => void;
    selectAllNodes: (allNodeIds: string[]) => void;
    clearSelection: () => void;
    selectEdge: (edgeId: string | null) => void;
    clearEdgeSelection: () => void;
    isNodeSelected: (nodeId: string) => boolean;

    startMarquee: (startX: number, startY: number) => void;
    updateMarquee: (currentX: number, currentY: number) => void;
    endMarquee: () => void;
    selectNodesInMarquee: (nodes: FlowNode[], viewport: FlowViewport) => void;
}

export const useSelectionStore = create<SelectionStoreState>((set, get) => ({
    selectedNodeIds: [],
    selectedEdgeId: null,
    
    // Box / Marquee selection state
    marquee: {
        isActive: false,
        startX: 0,
        startY: 0,
        currentX: 0,
        currentY: 0
    },

    selectNode: (nodeId, isMulti = false) => {
        set((state) => {
            if (isMulti) {
                const exists = state.selectedNodeIds.includes(nodeId);
                return {
                    selectedNodeIds: exists
                        ? state.selectedNodeIds.filter(id => id !== nodeId)
                        : [...state.selectedNodeIds, nodeId],
                    selectedEdgeId: null
                };
            }
            return {
                selectedNodeIds: [nodeId],
                selectedEdgeId: null
            };
        });
    },

    toggleNodeSelection: (nodeId) => {
        set((state) => {
            const exists = state.selectedNodeIds.includes(nodeId);
            return {
                selectedNodeIds: exists
                    ? state.selectedNodeIds.filter(id => id !== nodeId)
                    : [...state.selectedNodeIds, nodeId]
            };
        });
    },

    setSelectedNodes: (nodeIds) => {
        set({ selectedNodeIds: nodeIds || [], selectedEdgeId: null });
    },

    selectAllNodes: (allNodeIds) => {
        set({ selectedNodeIds: allNodeIds || [], selectedEdgeId: null });
    },

    clearSelection: () => {
        set({ selectedNodeIds: [], selectedEdgeId: null });
    },

    selectEdge: (edgeId) => {
        set({ selectedEdgeId: edgeId, selectedNodeIds: [] });
    },

    clearEdgeSelection: () => {
        set({ selectedEdgeId: null });
    },

    isNodeSelected: (nodeId) => {
        return get().selectedNodeIds.includes(nodeId);
    },

    // Marquee actions
    startMarquee: (startX, startY) => {
        set({
            marquee: {
                isActive: true,
                startX,
                startY,
                currentX: startX,
                currentY: startY
            }
        });
    },

    updateMarquee: (currentX, currentY) => {
        set((state) => ({
            marquee: {
                ...state.marquee,
                currentX,
                currentY
            }
        }));
    },

    endMarquee: () => {
        set({
            marquee: {
                isActive: false,
                startX: 0,
                startY: 0,
                currentX: 0,
                currentY: 0
            }
        });
    },

    // Compute nodes within marquee box in canvas coordinates
    selectNodesInMarquee: (nodes, viewport) => {
        const { marquee } = get();
        if (!marquee.isActive) return;

        const left = Math.min(marquee.startX, marquee.currentX);
        const right = Math.max(marquee.startX, marquee.currentX);
        const top = Math.min(marquee.startY, marquee.currentY);
        const bottom = Math.max(marquee.startY, marquee.currentY);

        // Min size threshold to count as a box selection (prevents tiny clicks from selecting everything)
        if (right - left < 5 && bottom - top < 5) return;

        // Convert marquee screen coordinates to graph world coordinates
        const graphLeft = (left - viewport.x) / viewport.zoom;
        const graphRight = (right - viewport.x) / viewport.zoom;
        const graphTop = (top - viewport.y) / viewport.zoom;
        const graphBottom = (bottom - viewport.y) / viewport.zoom;

        const NODE_WIDTH = 330;
        const NODE_HEIGHT = 200; // conservative estimate

        const inside = nodes.filter(node => {
            const nx = node.position?.x || 0;
            const ny = node.position?.y || 0;
            const nRight = nx + NODE_WIDTH;
            const nBottom = ny + NODE_HEIGHT;

            // Box intersection
            return nx < graphRight && nRight > graphLeft && ny < graphBottom && nBottom > graphTop;
        }).map(n => n.id);

        set({ selectedNodeIds: inside, selectedEdgeId: null });
    }
}));

export default useSelectionStore;
