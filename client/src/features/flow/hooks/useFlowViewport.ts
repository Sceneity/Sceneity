import { useCallback } from 'react';
import useFlowStore from '../state/useFlowStore';
import { FLOW_VIEWPORT } from '../constants/flowConstants';

export const useFlowViewport = () => {
    const { viewport, panBy, zoomTo, nodes } = useFlowStore();

    const zoomIn = useCallback(() => {
        const nextZoom = Math.min(FLOW_VIEWPORT.MAX_ZOOM, viewport.zoom + FLOW_VIEWPORT.ZOOM_STEP);
        zoomTo(nextZoom);
    }, [viewport.zoom, zoomTo]);

    const zoomOut = useCallback(() => {
        const nextZoom = Math.max(FLOW_VIEWPORT.MIN_ZOOM, viewport.zoom - FLOW_VIEWPORT.ZOOM_STEP);
        zoomTo(nextZoom);
    }, [viewport.zoom, zoomTo]);

    const resetZoom = useCallback((containerWidth = window.innerWidth, containerHeight = window.innerHeight) => {
        useFlowStore.getState().fitToScreen(containerWidth, containerHeight);
    }, []);

    /**
     * Fits all nodes in graph into visible viewport without overlapping header or bottom dock
     */
    const fitToScreen = useCallback((containerWidth = window.innerWidth, containerHeight = window.innerHeight) => {
        useFlowStore.getState().fitToScreen(containerWidth, containerHeight);
    }, []);

    /**
     * Centers and focuses view on a specific node
     */
    const focusOnNode = useCallback((nodeId: any, containerWidth = window.innerWidth, containerHeight = window.innerHeight) => {
        const node = nodes.find(n => n.id === nodeId);
        if (!node) return;

        const NODE_WIDTH = 340;
        const NODE_HEIGHT = 280;
        const targetZoom = Math.max(1.0, viewport.zoom);

        const targetX = containerWidth / 2 - (node.position.x + NODE_WIDTH / 2) * targetZoom;
        const targetY = containerHeight / 2 - (node.position.y + NODE_HEIGHT / 2) * targetZoom;

        useFlowStore.setState({
            viewport: {
                x: Math.round(targetX),
                y: Math.round(targetY),
                zoom: Number(targetZoom.toFixed(2))
            }
        });
    }, [nodes, viewport.zoom]);

    return {
        viewport,
        panBy,
        zoomTo,
        zoomIn,
        zoomOut,
        resetZoom,
        fitToScreen,
        focusOnNode
    };
};

export default useFlowViewport;
