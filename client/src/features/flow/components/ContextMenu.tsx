import React, { useEffect, useLayoutEffect, useRef } from 'react';
import useFlowStore from '../state/useFlowStore';
import useSelectionStore from '../state/useSelectionStore';
import useFlowUIStore from '../state/useFlowUIStore';
import { copyNodes, pasteNodes, hasClipboardData } from '../utils/clipboard';
import { autoLayout, alignNodes, distributeNodes } from '../engine/graphUtils';
import {
    Copy,
    Clipboard,
    Scissors,
    Trash2,
    Play,
    Layers,
    Maximize2,
    Plus,
    ArrowLeft,
    ArrowRight,
    ArrowUp,
    ArrowDown,
    MoveHorizontal,
    MoveVertical,
    Grid,
    Lock,
    Unlock
} from 'lucide-react';
import { toast } from 'react-toastify';
import './ContextMenu.css';

export const ContextMenu = ({ onOpenQuickAdd, onFitView, onRunSingleNode }: any) => {
    const { contextMenu, closeContextMenu, isGridVisible, toggleGrid } = useFlowUIStore();
    const { nodes, edges, deleteNode, deleteEdge, duplicateNode, setFlow, recordHistory } = useFlowStore();
    const { selectedNodeIds, clearSelection, setSelectedNodes, selectNode } = useSelectionStore();
    const menuRef = useRef<any>(null);

    useLayoutEffect(() => {
        if (contextMenu.isOpen && menuRef.current) {
            const menuWidth = 210;
            const menuHeight = 280;
            const posX = Math.min(contextMenu.x, window.innerWidth - menuWidth - 10);
            const posY = Math.min(contextMenu.y, window.innerHeight - menuHeight - 10);
            menuRef.current.style.left = `${posX}px`;
            menuRef.current.style.top = `${posY}px`;
        }
    }, [contextMenu.isOpen, contextMenu.x, contextMenu.y]);

    useEffect(() => {
        const handleClickOutside = (e: any) => {
            if (menuRef.current && !menuRef.current.contains(e.target)) {
                closeContextMenu();
            }
        };
        if (contextMenu.isOpen) {
            window.addEventListener('mousedown', handleClickOutside);
        }
        return () => window.removeEventListener('mousedown', handleClickOutside);
    }, [contextMenu.isOpen, closeContextMenu]);

    if (!contextMenu.isOpen) return null;

    const handleCopy = () => {
        const ids = selectedNodeIds.length > 0 ? selectedNodeIds : (contextMenu.targetId ? [contextMenu.targetId] : []);
        if (ids.length > 0) {
            copyNodes(ids, nodes, edges);
            toast.info(`Copied ${ids.length} node(s)`);
        }
        closeContextMenu();
    };

    const handleCut = () => {
        const ids = selectedNodeIds.length > 0 ? selectedNodeIds : (contextMenu.targetId ? [contextMenu.targetId] : []);
        if (ids.length > 0) {
            copyNodes(ids, nodes, edges);
            recordHistory();
            ids.forEach(id => deleteNode(id));
            clearSelection();
            toast.info(`Cut ${ids.length} node(s)`);
        }
        closeContextMenu();
    };

    const handlePaste = () => {
        const pasted = pasteNodes();
        if (pasted && pasted.nodes.length > 0) {
            recordHistory();
            const nextNodes = [...nodes, ...pasted.nodes];
            const nextEdges = [...edges, ...pasted.edges];
            setFlow({ nodes: nextNodes, edges: nextEdges });
            setSelectedNodes(pasted.nodes.map(n => n.id));
            toast.success(`Pasted ${pasted.nodes.length} node(s)`);
        }
        closeContextMenu();
    };

    const handleDelete = () => {
        recordHistory();
        if (contextMenu.type === 'edge' && contextMenu.targetId) {
            deleteEdge(contextMenu.targetId);
            toast.info('Connection deleted');
        } else {
            const ids = selectedNodeIds.length > 0 ? selectedNodeIds : (contextMenu.targetId ? [contextMenu.targetId] : []);
            ids.forEach(id => deleteNode(id));
            clearSelection();
            toast.info(`Deleted ${ids.length} node(s)`);
        }
        closeContextMenu();
    };

    const handleDuplicate = () => {
        const targetId = contextMenu.targetId || selectedNodeIds[0];
        if (targetId) {
            recordHistory();
            duplicateNode(targetId);
        }
        closeContextMenu();
    };

    const handleAutoLayout = () => {
        recordHistory();
        const laidOut = autoLayout(nodes, edges);
        setFlow({ nodes: laidOut });
        toast.success('Auto-layout applied');
        closeContextMenu();
    };

    const handleAlign = (alignment: any) => {
        if (selectedNodeIds.length < 2) return;
        recordHistory();
        const updated = alignNodes(selectedNodeIds, alignment, nodes);
        setFlow({ nodes: updated });
        closeContextMenu();
    };

    const handleDistribute = (direction: any) => {
        if (selectedNodeIds.length < 3) return;
        recordHistory();
        const updated = distributeNodes(selectedNodeIds, direction, nodes);
        setFlow({ nodes: updated });
        closeContextMenu();
    };

    return (
        <div
            ref={menuRef}
            className="flow-context-menu"
        >
            {contextMenu.type === 'node' && (
                <>
                    <button
                        className="flow-context-item highlight"
                        onClick={() => {
                            if (onRunSingleNode && contextMenu.targetId) onRunSingleNode(contextMenu.targetId);
                            closeContextMenu();
                        }}
                    >
                        <Play size={14} className="text-[#106876]" />
                        <span>Run Node</span>
                    </button>
                    <button
                        className="flow-context-item"
                        onClick={() => {
                            const targetNode = nodes.find(n => n.id === contextMenu.targetId);
                            if (targetNode) {
                                const nextLocked = !targetNode.locked;
                                useFlowStore.getState().updateNode(targetNode.id, { locked: nextLocked });
                                toast.info(nextLocked ? 'Node locked' : 'Node unlocked');
                            }
                            closeContextMenu();
                        }}
                    >
                        {nodes.find(n => n.id === contextMenu.targetId)?.locked ? <Unlock size={14} /> : <Lock size={14} />}
                        <span>{nodes.find(n => n.id === contextMenu.targetId)?.locked ? 'Unlock Node' : 'Lock Node'}</span>
                    </button>
                    <div className="flow-context-divider" />
                    <button className="flow-context-item" onClick={handleDuplicate}>
                        <Layers size={14} />
                        <span>Duplicate</span>
                        <span className="flow-context-shortcut">Ctrl+D</span>
                    </button>
                    <button className="flow-context-item" onClick={handleCopy}>
                        <Copy size={14} />
                        <span>Copy</span>
                        <span className="flow-context-shortcut">Ctrl+C</span>
                    </button>
                    <button className="flow-context-item" onClick={handleCut}>
                        <Scissors size={14} />
                        <span>Cut</span>
                        <span className="flow-context-shortcut">Ctrl+X</span>
                    </button>

                    {selectedNodeIds.length >= 2 && (
                        <>
                            <div className="flow-context-divider" />
                            <div className="flow-context-submenu-label">Align Selected ({selectedNodeIds.length})</div>
                            <div className="flow-context-button-grid">
                                <button title="Align Left" onClick={() => handleAlign('left')}><ArrowLeft size={13} /></button>
                                <button title="Align Top" onClick={() => handleAlign('top')}><ArrowUp size={13} /></button>
                                <button title="Align Right" onClick={() => handleAlign('right')}><ArrowRight size={13} /></button>
                                <button title="Align Bottom" onClick={() => handleAlign('bottom')}><ArrowDown size={13} /></button>
                                {selectedNodeIds.length >= 3 && (
                                    <>
                                        <button title="Distribute Horizontally" onClick={() => handleDistribute('horizontal')}><MoveHorizontal size={13} /></button>
                                        <button title="Distribute Vertically" onClick={() => handleDistribute('vertical')}><MoveVertical size={13} /></button>
                                    </>
                                )}
                            </div>
                        </>
                    )}

                    <div className="flow-context-divider" />
                    <button className="flow-context-item danger" onClick={handleDelete}>
                        <Trash2 size={14} />
                        <span>Delete</span>
                        <span className="flow-context-shortcut">Del</span>
                    </button>
                </>
            )}

            {contextMenu.type === 'edge' && (
                <button className="flow-context-item danger" onClick={handleDelete}>
                    <Trash2 size={14} />
                    <span>Delete Connection</span>
                    <span className="flow-context-shortcut">Del</span>
                </button>
            )}

            {contextMenu.type === 'canvas' && (
                <>
                    <button
                        className="flow-context-item highlight"
                        onClick={() => {
                            if (onOpenQuickAdd) onOpenQuickAdd({ x: contextMenu.x, y: contextMenu.y });
                            closeContextMenu();
                        }}
                    >
                        <Plus size={14} className="text-[#106876]" />
                        <span>Add Node...</span>
                        <span className="flow-context-shortcut">Space</span>
                    </button>
                    <button
                        className="flow-context-item"
                        onClick={handlePaste}
                        disabled={!hasClipboardData()}
                    >
                        <Clipboard size={14} />
                        <span>Paste</span>
                        <span className="flow-context-shortcut">Ctrl+V</span>
                    </button>
                    <div className="flow-context-divider" />
                    <button className="flow-context-item" onClick={handleAutoLayout}>
                        <Layers size={14} />
                        <span>Auto-Layout Graph</span>
                        <span className="flow-context-shortcut">Ctrl+Shift+L</span>
                    </button>
                    <button
                        className="flow-context-item"
                        onClick={() => {
                            if (onFitView) onFitView();
                            closeContextMenu();
                        }}
                    >
                        <Maximize2 size={14} />
                        <span>Fit to Screen</span>
                        <span className="flow-context-shortcut">Ctrl+0</span>
                    </button>
                    <button
                        className="flow-context-item"
                        onClick={() => {
                            toggleGrid();
                            closeContextMenu();
                        }}
                    >
                        <Grid size={14} />
                        <span>{isGridVisible ? 'Hide Dot Grid' : 'Show Dot Grid'}</span>
                        <span className="flow-context-shortcut">G</span>
                    </button>
                </>
            )}
        </div>
    );
};

export default ContextMenu;
