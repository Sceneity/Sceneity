import { useCallback } from 'react';
import useFlowStore from '../state/useFlowStore';
import useSelectionStore from '../state/useSelectionStore';
import { alignNodes as calcAlignNodes, distributeNodes as calcDistributeNodes, snapToGrid } from '../engine/graphUtils';

export const useFlowSelection = () => {
    const { nodes, setFlow, updateNodePosition, recordHistory } = useFlowStore();
    const { selectedNodeIds, clearSelection, setSelectedNodes } = useSelectionStore();

    /**
     * Moves all currently selected nodes by delta (dx, dy)
     */
    const moveSelectedNodes = useCallback((dx: any, dy: any, snap = false) => {
        if (!selectedNodeIds || selectedNodeIds.length === 0) return;

        const updatedNodes = nodes.map(node => {
            if (!selectedNodeIds.includes(node.id)) return node;

            let nextX = node.position.x + dx;
            let nextY = node.position.y + dy;

            if (snap) {
                const snapped = snapToGrid({ x: nextX, y: nextY });
                nextX = snapped.x;
                nextY = snapped.y;
            }

            return {
                ...node,
                position: { x: nextX, y: nextY }
            };
        });

        setFlow({ nodes: updatedNodes });
    }, [nodes, selectedNodeIds, setFlow]);

    /**
     * Align selected nodes
     */
    const align = useCallback((alignment: any) => {
        if (selectedNodeIds.length < 2) return;
        recordHistory();
        const updated = calcAlignNodes(selectedNodeIds, alignment, nodes);
        setFlow({ nodes: updated });
    }, [selectedNodeIds, nodes, recordHistory, setFlow]);

    /**
     * Distribute selected nodes
     */
    const distribute = useCallback((direction: any) => {
        if (selectedNodeIds.length < 3) return;
        recordHistory();
        const updated = calcDistributeNodes(selectedNodeIds, direction, nodes);
        setFlow({ nodes: updated });
    }, [selectedNodeIds, nodes, recordHistory, setFlow]);

    return {
        selectedNodeIds,
        selectedCount: selectedNodeIds.length,
        moveSelectedNodes,
        align,
        distribute,
        clearSelection
    };
};

export default useFlowSelection;
