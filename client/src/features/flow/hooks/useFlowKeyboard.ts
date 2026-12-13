import { useEffect } from 'react';
import useFlowStore from '../state/useFlowStore';
import useSelectionStore from '../state/useSelectionStore';
import useFlowUIStore from '../state/useFlowUIStore';
import { copyNodes, pasteNodes } from '../utils/clipboard';
import { autoLayout } from '../engine/graphUtils';
import { toast } from 'react-toastify';

export const useFlowKeyboard = ({ onSave, onOpenQuickAdd, onFitView }: any) => {
    const {
        nodes,
        edges,
        deleteNode,
        deleteEdge,
        recordHistory,
        undo,
        redo,
        setFlow
    } = useFlowStore();

    const {
        selectedNodeIds,
        selectedEdgeId,
        selectAllNodes,
        clearSelection,
        clearEdgeSelection,
        setSelectedNodes
    } = useSelectionStore();

    const {
        setActiveTool,
        toggleSearch,
        toggleShortcuts,
        toggleMinimap,
        toggleGrid,
        closeContextMenu,
        closeAllDrawers
    } = useFlowUIStore();

    useEffect(() => {
        const handleKeyDown = (e: any) => {
            // Ignore keystrokes when typing in inputs or textareas (except Escape)
            const isTyping = ['INPUT', 'TEXTAREA'].includes(e.target.tagName) || e.target.isContentEditable;
            if (isTyping && e.key !== 'Escape') return;

            const isCtrlOrCmd = e.ctrlKey || e.metaKey;

            // Save: Ctrl + S
            if (isCtrlOrCmd && e.key.toLowerCase() === 's') {
                e.preventDefault();
                if (onSave) onSave();
                return;
            }

            // Undo: Ctrl + Z
            if (isCtrlOrCmd && !e.shiftKey && e.key.toLowerCase() === 'z') {
                e.preventDefault();
                undo();
                return;
            }

            // Redo: Ctrl + Y or Ctrl + Shift + Z
            if ((isCtrlOrCmd && e.key.toLowerCase() === 'y') || (isCtrlOrCmd && e.shiftKey && e.key.toLowerCase() === 'z')) {
                e.preventDefault();
                redo();
                return;
            }

            // Copy: Ctrl + C
            if (isCtrlOrCmd && e.key.toLowerCase() === 'c') {
                if (selectedNodeIds.length > 0) {
                    e.preventDefault();
                    copyNodes(selectedNodeIds, nodes, edges);
                    toast.info(`Copied ${selectedNodeIds.length} node(s)`);
                }
                return;
            }

            // Paste: Ctrl + V
            if (isCtrlOrCmd && e.key.toLowerCase() === 'v') {
                e.preventDefault();
                const pasted = pasteNodes();
                if (pasted && pasted.nodes.length > 0) {
                    recordHistory();
                    const nextNodes = [...nodes, ...pasted.nodes];
                    const nextEdges = [...edges, ...pasted.edges];
                    setFlow({ nodes: nextNodes, edges: nextEdges });
                    setSelectedNodes(pasted.nodes.map(n => n.id));
                    toast.success(`Pasted ${pasted.nodes.length} node(s)`);
                }
                return;
            }

            // Cut: Ctrl + X
            if (isCtrlOrCmd && e.key.toLowerCase() === 'x') {
                if (selectedNodeIds.length > 0) {
                    e.preventDefault();
                    copyNodes(selectedNodeIds, nodes, edges);
                    recordHistory();
                    selectedNodeIds.forEach(id => deleteNode(id));
                    clearSelection();
                    toast.info(`Cut ${selectedNodeIds.length} node(s)`);
                }
                return;
            }

            // Duplicate: Ctrl + D
            if (isCtrlOrCmd && e.key.toLowerCase() === 'd') {
                if (selectedNodeIds.length > 0) {
                    e.preventDefault();
                    copyNodes(selectedNodeIds, nodes, edges);
                    const pasted = pasteNodes();
                    if (pasted && pasted.nodes.length > 0) {
                        recordHistory();
                        const nextNodes = [...nodes, ...pasted.nodes];
                        const nextEdges = [...edges, ...pasted.edges];
                        setFlow({ nodes: nextNodes, edges: nextEdges });
                        setSelectedNodes(pasted.nodes.map(n => n.id));
                    }
                }
                return;
            }

            // Select All: Ctrl + A
            if (isCtrlOrCmd && e.key.toLowerCase() === 'a') {
                e.preventDefault();
                selectAllNodes(nodes.map(n => n.id));
                return;
            }

            // Search: Ctrl + F
            if (isCtrlOrCmd && e.key.toLowerCase() === 'f') {
                e.preventDefault();
                toggleSearch();
                return;
            }

            // Auto-layout: Ctrl + Shift + L
            if (isCtrlOrCmd && e.shiftKey && e.key.toLowerCase() === 'l') {
                e.preventDefault();
                recordHistory();
                const laidOutNodes = autoLayout(nodes, edges);
                setFlow({ nodes: laidOutNodes });
                toast.success('Graph auto-layout applied');
                return;
            }

            // Zoom In: Ctrl + Plus (= or +)
            if (isCtrlOrCmd && (e.key === '=' || e.key === '+' || e.code === 'Equal' || e.code === 'NumpadAdd')) {
                e.preventDefault();
                const cur = useFlowStore.getState().viewport.zoom || 1;
                const next = Math.min(2.5, Number((cur + 0.15).toFixed(2)));
                useFlowStore.getState().zoomTo(next);
                return;
            }

            // Zoom Out: Ctrl + Minus (- or _)
            if (isCtrlOrCmd && (e.key === '-' || e.key === '_' || e.code === 'Minus' || e.code === 'NumpadSubtract')) {
                e.preventDefault();
                const cur = useFlowStore.getState().viewport.zoom || 1;
                const next = Math.max(0.2, Number((cur - 0.15).toFixed(2)));
                useFlowStore.getState().zoomTo(next);
                return;
            }

            // Fit All to Screen: Shift + 1
            if (e.shiftKey && !isCtrlOrCmd && (e.key === '1' || e.key === '!' || e.code === 'Digit1')) {
                e.preventDefault();
                useFlowStore.getState().fitToScreen();
                toast.info('Fit all nodes to screen');
                return;
            }

            // Reset View (100% Centered): Ctrl + 0
            if (isCtrlOrCmd && (e.key === '0' || e.code === 'Digit0')) {
                e.preventDefault();
                useFlowStore.getState().resetToCenter();
                toast.info('Reset view to 100%');
                return;
            }

            // Delete / Backspace: Delete selected nodes or selected edge
            if (e.key === 'Delete' || e.key === 'Backspace') {
                if (selectedNodeIds.length > 0) {
                    e.preventDefault();
                    recordHistory();
                    selectedNodeIds.forEach(id => deleteNode(id));
                    clearSelection();
                    toast.info(`Deleted ${selectedNodeIds.length} node(s)`);
                } else if (selectedEdgeId) {
                    e.preventDefault();
                    recordHistory();
                    deleteEdge(selectedEdgeId);
                    clearEdgeSelection();
                    toast.info('Connection deleted');
                }
                return;
            }

            // Quick Add: Space
            if (e.key === ' ') {
                e.preventDefault();
                if (onOpenQuickAdd) onOpenQuickAdd();
                return;
            }

            // Escape: Clear selections and close overlays
            if (e.key === 'Escape') {
                clearSelection();
                clearEdgeSelection();
                closeContextMenu();
                closeAllDrawers();
                return;
            }

            // Tool Shortcuts (no ctrl)
            if (!isCtrlOrCmd && !e.altKey && !e.shiftKey) {
                if (e.key.toLowerCase() === 'v') {
                    setActiveTool('select');
                } else if (e.key.toLowerCase() === 'h') {
                    setActiveTool('hand');
                } else if (e.key.toLowerCase() === 'c') {
                    setActiveTool('comment');
                } else if (e.key.toLowerCase() === 'm') {
                    toggleMinimap();
                } else if (e.key.toLowerCase() === 'g') {
                    toggleGrid();
                } else if (e.key === '?') {
                    toggleShortcuts();
                }
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [
        nodes,
        edges,
        selectedNodeIds,
        selectedEdgeId,
        onSave,
        onOpenQuickAdd,
        onFitView,
        deleteNode,
        deleteEdge,
        recordHistory,
        undo,
        redo,
        setFlow,
        selectAllNodes,
        clearSelection,
        clearEdgeSelection,
        setSelectedNodes,
        setActiveTool,
        toggleSearch,
        toggleShortcuts,
        toggleMinimap,
        toggleGrid,
        closeContextMenu,
        closeAllDrawers
    ]);
};

export default useFlowKeyboard;
