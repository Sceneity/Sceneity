import React, { useCallback, useLayoutEffect, useRef, useState } from 'react';
import { 
    Image as ImageIcon, Video, Mic, Film, Copy, Trash2, 
    Download, ChevronDown, ChevronRight, Repeat, Sparkles, Sliders, Box, Layers,
    Lock, Unlock, Camera, Sun, Palette, Smile, FileCode, Wand2, UserCheck, Compass, ShieldCheck,
    ListFilter, Clapperboard, CheckCircle2, RotateCcw, Brain, Scissors, Type, Volume2, Move,
    Clock, Loader2, Check
} from 'lucide-react';
import MenuIcon from '../../../../assets/icons/Menu';
import { NODE_REGISTRY } from '../../types/nodeTypes';
import { useFlowStore } from '../../state/useFlowStore';
import useSelectionStore from '../../state/useSelectionStore';
import useFlowUIStore from '../../state/useFlowUIStore';
import { snapToGrid } from '../../engine/graphUtils';
import { toast } from 'react-toastify';
import './BaseNode.css';

const ICON_MAP = {
    Image: ImageIcon,
    Video: Video,
    Mic: Mic,
    Film: Film,
    Sparkles: Sparkles,
    Sliders: Sliders,
    Box: Box,
    Layers: Layers,
    Lock: Lock,
    Unlock: Unlock,
    Camera: Camera,
    Sun: Sun,
    Palette: Palette,
    Smile: Smile,
    FileCode: FileCode,
    Wand2: Wand2,
    UserCheck: UserCheck,
    Compass: Compass,
    ShieldCheck: ShieldCheck,
    ListFilter: ListFilter,
    Clapperboard: Clapperboard,
    CheckCircle2: CheckCircle2,
    RotateCcw: RotateCcw,
    Brain: Brain,
    Scissors: Scissors,
    Type: Type,
    Volume2: Volume2,
    Move: Move
};

export default function BaseNode({ node, children, onStartConnect }: any) {
    const cardRef = useRef<any>(null);
    const selectedNodeId = useFlowStore((s) => s.selectedNodeId);
    const setSelectedNodeId = useFlowStore((s) => s.setSelectedNodeId);
    const deleteNode = useFlowStore((s) => s.deleteNode);
    const duplicateNode = useFlowStore((s) => s.duplicateNode);
    const nodeState = useFlowStore((s) => s.nodeStates[node.id]) || { status: 'IDLE' };
    const recordHistory = useFlowStore((s) => s.recordHistory);

    const { selectedNodeIds, selectNode, toggleNodeSelection, isNodeSelected } = useSelectionStore();
    const { openContextMenu, isSnapToGrid } = useFlowUIStore();
    const [isCollapsed, setIsCollapsed] = useState(false);

    useLayoutEffect(() => {
        if (cardRef.current) {
            const posX = node.position?.x ?? 0;
            const posY = node.position?.y ?? 0;
            cardRef.current.style.transform = `translate3d(${posX}px, ${posY}px, 0)`;
        }
    }, [node.position?.x, node.position?.y]);

    const def: Record<string, any> = NODE_REGISTRY[node.type] || {};
    const IconComponent = (ICON_MAP as Record<string, any>)[def.icon] || ImageIcon;
    const isSelected = isNodeSelected(node.id) || selectedNodeId === node.id;
    const config = node.config || {};

    const isDraggingRef = useRef(false);
    const hasDraggedRef = useRef(false);
    const lastDragEndTime = useRef(0);
    const dragInitialNodes = useRef<Array<{ id: string; x: number; y: number }>>([]);
    const dragMouseStart = useRef({ x: 0, y: 0 });

    // Node drag handling — supports dragging ALL selected nodes together from header OR card body
    const handleDragStart = useCallback((e: any) => {
        if (e.button !== 0) return; // Only left click drags
        if (node.locked || node.isLocked) return; // Locked nodes cannot be dragged

        // Do not initiate drag if user clicked an interactive child control
        const target = e.target;
        if (target.closest('button, input, textarea, select, .flow-port-badge-wrapper, .flow-port-circular-badge, a, [data-interactive]')) {
            return;
        }

        e.stopPropagation();

        const isMulti = e.shiftKey || e.ctrlKey || e.metaKey;
        if (isMulti) {
            toggleNodeSelection(node.id);
        } else {
            const currentSelected = useSelectionStore.getState().selectedNodeIds || [];
            if (!currentSelected.includes(node.id)) {
                selectNode(node.id, false);
                // DO NOT call setSelectedNodeId here — dragging a node should never open properties!
            }
        }

        isDraggingRef.current = true;
        hasDraggedRef.current = false;
        dragMouseStart.current = { x: e.clientX, y: e.clientY };

        // Snapshot current positions of all active selected nodes from latest store state
        const currentNodes = useFlowStore.getState().nodes || [];
        const currentSelectedIds = useSelectionStore.getState().selectedNodeIds || [];
        const activeIds = currentSelectedIds.includes(node.id) ? currentSelectedIds : [node.id];
        dragInitialNodes.current = currentNodes
            .filter(n => activeIds.includes(n.id))
            .map(n => ({ id: n.id, x: n.position?.x ?? 0, y: n.position?.y ?? 0 }));

        let hasMoved = false;

        let rafId: number | null = null;
        let latestEvent: any = null;

        const updatePosition = () => {
            if (!isDraggingRef.current || !latestEvent) return;

            const dist = Math.hypot(latestEvent.clientX - dragMouseStart.current.x, latestEvent.clientY - dragMouseStart.current.y);
            if (dist > 3) {
                hasMoved = true;
                hasDraggedRef.current = true;
            }

            if (!hasMoved) return;

            // Compute delta scaled strictly by live viewport zoom so card stays 1:1 with cursor
            const currentZoom = useFlowStore.getState().viewport?.zoom || 1;
            const dx = (latestEvent.clientX - dragMouseStart.current.x) / currentZoom;
            const dy = (latestEvent.clientY - dragMouseStart.current.y) / currentZoom;

            const allNodes = useFlowStore.getState().nodes || [];
            const positionsMap: Record<string, { x: number; y: number }> = {};
            dragInitialNodes.current.forEach(item => {
                positionsMap[item.id] = {
                    x: Math.round(item.x + (Number.isFinite(dx) ? dx : 0)),
                    y: Math.round(item.y + (Number.isFinite(dy) ? dy : 0))
                };
            });

            useFlowStore.getState().updateNodePositions(positionsMap);
            rafId = null;
        };

        const handleMouseMove = (moveEvent: any) => {
            if (!isDraggingRef.current) return;
            latestEvent = moveEvent;
            if (!rafId) {
                rafId = requestAnimationFrame(updatePosition);
            }
        };

        const handleMouseUp = () => {
            if (rafId) {
                cancelAnimationFrame(rafId);
                rafId = null;
            }
            if (isDraggingRef.current) {
                isDraggingRef.current = false;
                if (hasMoved) {
                    recordHistory();

                    // Apply grid snap if enabled
                    if (useFlowUIStore.getState().isSnapToGrid) {
                        const allNodes = useFlowStore.getState().nodes || [];
                        const snappedNodes = allNodes.map(n => {
                            const isMoved = dragInitialNodes.current.some(item => item.id === n.id);
                            if (!isMoved) return n;
                            return {
                                ...n,
                                position: snapToGrid(n.position)
                            };
                        });
                        useFlowStore.getState().setNodes(snappedNodes);
                    }
                }
            }
            if (hasMoved) {
                lastDragEndTime.current = Date.now();
            }
            window.removeEventListener('mousemove', handleMouseMove);
            window.removeEventListener('mouseup', handleMouseUp);
            setTimeout(() => {
                hasDraggedRef.current = false;
            }, 300);
        };

        window.addEventListener('mousemove', handleMouseMove, { passive: true });
        window.addEventListener('mouseup', handleMouseUp);
    }, [node.id, node.locked, node.isLocked, selectNode, toggleNodeSelection, recordHistory]);

    // Touch drag handling for mobile and tablet touchscreens
    const handleTouchStart = useCallback((e: any) => {
        if (e.touches.length !== 1) return;
        if (node.locked || node.isLocked) return;
        const target = e.target;
        if (target.closest('button, input, textarea, select, .flow-port-badge-wrapper, .flow-port-circular-badge, a, [data-interactive]')) {
            return;
        }

        e.stopPropagation();
        const touch = e.touches[0];

        const currentSelected = useSelectionStore.getState().selectedNodeIds || [];
        if (!currentSelected.includes(node.id)) {
            selectNode(node.id, false);
            // DO NOT call setSelectedNodeId here
        }

        isDraggingRef.current = true;
        hasDraggedRef.current = false;
        dragMouseStart.current = { x: touch.clientX, y: touch.clientY };

        const currentNodes = useFlowStore.getState().nodes || [];
        const currentSelectedIds = useSelectionStore.getState().selectedNodeIds || [];
        const activeIds = currentSelectedIds.includes(node.id) ? currentSelectedIds : [node.id];
        dragInitialNodes.current = currentNodes
            .filter(n => activeIds.includes(n.id))
            .map(n => ({ id: n.id, x: n.position?.x ?? 0, y: n.position?.y ?? 0 }));

        let hasMoved = false;

        let rafId: number | null = null;
        let latestTouch: any = null;

        const updatePosition = () => {
            if (!isDraggingRef.current || !latestTouch) return;

            const dist = Math.hypot(latestTouch.clientX - dragMouseStart.current.x, latestTouch.clientY - dragMouseStart.current.y);
            if (dist > 3) {
                hasMoved = true;
                hasDraggedRef.current = true;
            }

            if (!hasMoved) return;

            const currentZoom = useFlowStore.getState().viewport?.zoom || 1;
            const dx = (latestTouch.clientX - dragMouseStart.current.x) / currentZoom;
            const dy = (latestTouch.clientY - dragMouseStart.current.y) / currentZoom;

            const positionsMap: Record<string, { x: number; y: number }> = {};
            dragInitialNodes.current.forEach(item => {
                positionsMap[item.id] = {
                    x: Math.round(item.x + (Number.isFinite(dx) ? dx : 0)),
                    y: Math.round(item.y + (Number.isFinite(dy) ? dy : 0))
                };
            });

            useFlowStore.getState().updateNodePositions(positionsMap);
            rafId = null;
        };

        const handleTouchMove = (moveEvent: any) => {
            if (!isDraggingRef.current || moveEvent.touches.length !== 1) return;
            latestTouch = moveEvent.touches[0];
            if (!rafId) {
                rafId = requestAnimationFrame(updatePosition);
            }
        };

        const handleTouchEnd = () => {
            if (rafId) {
                cancelAnimationFrame(rafId);
                rafId = null;
            }
            if (isDraggingRef.current) {
                isDraggingRef.current = false;
                if (hasMoved) {
                    recordHistory();
                    if (useFlowUIStore.getState().isSnapToGrid) {
                        const allNodes = useFlowStore.getState().nodes || [];
                        const snappedNodes = allNodes.map(n => {
                            const isMoved = dragInitialNodes.current.some(item => item.id === n.id);
                            if (!isMoved) return n;
                            return {
                                ...n,
                                position: snapToGrid(n.position)
                            };
                        });
                        useFlowStore.getState().setNodes(snappedNodes);
                    }
                }
            }
            if (hasMoved) {
                lastDragEndTime.current = Date.now();
            }
            window.removeEventListener('touchmove', handleTouchMove);
            window.removeEventListener('touchend', handleTouchEnd);
            window.removeEventListener('touchcancel', handleTouchEnd);
            setTimeout(() => {
                hasDraggedRef.current = false;
            }, 300);
        };

        window.addEventListener('touchmove', handleTouchMove, { passive: false });
        window.addEventListener('touchend', handleTouchEnd);
        window.addEventListener('touchcancel', handleTouchEnd);
    }, [node.id, node.locked, node.isLocked, selectNode, recordHistory]);

    const handleNodeContextMenu = useCallback((e: any) => {
        e.preventDefault();
        e.stopPropagation();
        if (!selectedNodeIds.includes(node.id)) {
            selectNode(node.id, false);
        }
        openContextMenu({
            x: e.clientX,
            y: e.clientY,
            type: 'node',
            targetId: node.id
        });
    }, [node.id, selectedNodeIds, selectNode, openContextMenu]);

    // Handle output socket connection initiation (Mouse)
    const handleSocketMouseDown = useCallback((e: any, handleName: any, portType: any) => {
        e.stopPropagation();
        const rect = e.currentTarget.getBoundingClientRect();
        const startX = rect.left + rect.width / 2;
        const startY = rect.top + rect.height / 2;
        onStartConnect?.({
            source: node.id,
            sourceHandle: handleName,
            sourceType: portType,
            startX,
            startY
        });
    }, [node.id, onStartConnect]);

    // Handle output socket connection initiation (Touch)
    const handleSocketTouchStart = useCallback((e: any, handleName: any, portType: any) => {
        e.stopPropagation();
        if (e.touches.length !== 1) return;
        const touch = e.touches[0];
        const rect = e.currentTarget.getBoundingClientRect();
        const startX = rect.left + rect.width / 2;
        const startY = rect.top + rect.height / 2;
        onStartConnect?.({
            source: node.id,
            sourceHandle: handleName,
            sourceType: portType,
            startX,
            startY
        });
    }, [node.id, onStartConnect]);

    const inputs = def.inputs || {};
    const outputs = def.outputs || {};

    const modelName = config.model || (node.type.includes('image') ? 'Nano Banana 2' : node.type.includes('video') ? 'Veo 3.1 Fast' : node.type.includes('audio') ? 'Eleven Multilingual v2' : '');
    const aspectRatio = config.aspectRatio || '16:9';
    const quality = config.quality || (config.resolution ? config.resolution : '1K');
    const isComposition = node.type === 'output.send_to_project' || node.type === 'composition' || node.type === 'timeline_output';

    // Helper to render cute circular port badge matching reference image
    const renderSocketBadge = (name: any, port: any, isOutput = false, index = 0, total = 1) => {
        const portType = port.type;
        let badgeClass = 'port-badge-text';
        let content = <span className="text-[10px] font-bold">T</span>;

        if (portType === 'image' || portType === 'image[]') {
            badgeClass = 'port-badge-image';
            content = <ImageIcon size={10} />;
        } else if (portType === 'video' || portType === 'video[]') {
            badgeClass = 'port-badge-video';
            content = <Video size={10} />;
        } else if (portType === 'audio' || portType === 'audio[]' || portType === 'voice') {
            badgeClass = 'port-badge-audio';
            content = <Mic size={10} />;
        } else if (portType === 'timeline') {
            badgeClass = 'port-badge-video';
            content = <Film size={10} />;
        }

        // Dedicated vertical alignment classes matching media / prompt / audio rows
        let posClass = '';
        let customTop = null;

        if (isOutput) {
            if (name === 'image' || name === 'video') posClass = 'socket-pos-media';
            else if (name === 'audio') posClass = 'socket-pos-audio';
        } else {
            if (name === 'image') posClass = 'socket-pos-media';
            else if (name === 'prompt' || name === 'text') posClass = 'socket-pos-prompt';
        }

        if (!posClass) {
            posClass = total === 1 ? 'port-idx-single' : `port-idx-${Math.min(index, 6)}`;
        }

        return (
            <div 
                key={`${isOutput ? 'out' : 'in'}_${name}`}
                className={`flow-port-badge-wrapper ${isOutput ? 'output' : 'input'} ${posClass}`}
                data-node-id={node.id} 
                data-handle={name} 
                data-type={portType}
                title={`${isOutput ? 'Output' : 'Input'}: ${port.label || name} (${portType})`}
                onMouseDown={isOutput ? (e) => handleSocketMouseDown(e, name, portType) : undefined}
                onTouchStart={isOutput ? (e) => handleSocketTouchStart(e, name, portType) : undefined}
            >
                <div className={`flow-port-circular-badge ${badgeClass} ${isOutput ? 'output' : 'input'}`}>
                    {content}
                </div>
            </div>
        );
    };

    return (
        <div 
            ref={cardRef}
            className={`flow-node-card ${isSelected ? 'selected' : ''} ${isCollapsed ? 'is-collapsed' : ''} status-${nodeState.status.toLowerCase()}`}
            onMouseDown={handleDragStart}
            onTouchStart={handleTouchStart}
            onClick={(e) => {
                e.stopPropagation();
                // If user was moving or dragging the node, DO NOT open node properties!
                if (hasDraggedRef.current || (Date.now() - lastDragEndTime.current < 250)) {
                    return;
                }
                const isMulti = e.shiftKey || e.ctrlKey || e.metaKey;
                selectNode(node.id, isMulti);
                if (!isMulti) {
                    setSelectedNodeId(node.id);
                }
            }}
            onDoubleClick={(e) => { e.stopPropagation(); }}
            onContextMenu={handleNodeContextMenu}
        >
            {/* ─── Left Border Input Sockets (Rendered for non-composition nodes) ─── */}
            {!isComposition && (
                <div className="flow-socket-container left">
                    {Object.entries(inputs).map(([name, port], idx, arr) => 
                        renderSocketBadge(name, port, false, idx, arr.length)
                    )}
                </div>
            )}

            {/* ─── Right Border Output Sockets (Rendered for non-composition nodes) ─── */}
            {!isComposition && (
                <div className="flow-socket-container right">
                    {Object.entries(outputs).map(([name, port], idx, arr) => 
                        renderSocketBadge(name, port, true, idx, arr.length)
                    )}
                </div>
            )}

            {/* ─── Clean Header (Reference Image Style) ─── */}
            <div className="flow-node-header" onMouseDown={handleDragStart} onTouchStart={handleTouchStart}>
                <div className="flow-node-title-group">
                    <button
                        type="button"
                        className="flow-node-collapse-btn"
                        onClick={(e) => { e.stopPropagation(); setIsCollapsed(prev => !prev); }}
                        title={isCollapsed ? 'Expand node' : 'Collapse node'}
                    >
                        {isCollapsed ? <ChevronRight size={12} /> : <ChevronDown size={12} />}
                    </button>
                    <IconComponent size={12} className="text-slate-400" />
                    <span className="flow-node-title truncate max-w-[180px]">{node.label || def.label || 'Node'}</span>
                </div>

                <div className="flow-node-header-actions">
                    {/* Live Node State Pill */}
                    {nodeState.status === 'RUNNING' && (
                        <span className="flow-node-state-pill running">
                            <Loader2 size={9} className="animate-spin" /> RUNNING
                        </span>
                    )}
                    {nodeState.status === 'COMPLETED' && (
                        <span className="flow-node-state-pill completed">
                            <Check size={9} /> DONE
                        </span>
                    )}
                    {nodeState.status === 'WAITING_APPROVAL' && (
                        <button
                            type="button"
                            className="flow-node-state-pill approval"
                            onClick={(e) => {
                                e.stopPropagation();
                                useFlowStore.getState().updateNodeState(node.id, { status: 'RUNNING', progress: 10, error: null });
                                toast.info(`Approved execution for "${node.label || def.label}"`);
                                if ((window as any).__flowRunSingleNode) (window as any).__flowRunSingleNode(node.id);
                            }}
                            title="Expensive generation requires approval. Click to Approve & Execute"
                        >
                            <Check size={9} /> APPROVE
                        </button>
                    )}
                    {nodeState.status === 'FAILED' && (
                        <button
                            type="button"
                            className="flow-node-state-pill failed"
                            onClick={(e) => {
                                e.stopPropagation();
                                useFlowStore.getState().updateNodeState(node.id, { status: 'RUNNING', progress: 10, error: null });
                                toast.info(`Retrying "${node.label || def.label}"...`);
                                if ((window as any).__flowRunSingleNode) (window as any).__flowRunSingleNode(node.id);
                            }}
                            title="Execution Failed. Click to Retry"
                        >
                            <RotateCcw size={9} /> RETRY
                        </button>
                    )}
                    {nodeState.status === 'WAITING' && (
                        <span className="flow-node-state-pill waiting">
                            <Clock size={9} /> WAITING
                        </span>
                    )}

                    <button
                        type="button"
                        className="flow-node-lock-btn"
                        onClick={(e) => {
                            e.stopPropagation();
                            const isLocked = !node.locked;
                            useFlowStore.getState().updateNode(node.id, { locked: isLocked });
                            toast.info(isLocked ? `Locked node "${node.label || def.label}"` : `Unlocked node "${node.label || def.label}"`);
                        }}
                        title={node.locked ? 'Unlock node (allow moving)' : 'Lock node (prevent moving)'}
                    >
                        {node.locked ? <Lock size={11} className="text-amber-500" /> : <Unlock size={11} className="opacity-40 hover:opacity-100" />}
                    </button>
                    {modelName && !isComposition && (
                        <span className="flow-node-model-text">{modelName}</span>
                    )}
                </div>
            </div>

            {!isCollapsed && (
                <>
                    {/* ─── Node Body ─── */}
                    <div className="flow-node-body">
                        {children}
                    </div>

                    {/* ─── Node Bottom Control Bar (Reference Image Style) ─── */}
                    <div className="flow-node-footer-bar">
                        {!isComposition ? (
                            <>
                                <div className="flow-node-footer-left">
                                    {modelName && (
                                        <button type="button" className="flow-node-footer-pill" title="Model Selector">
                                            <span>{modelName}</span>
                                            <ChevronDown size={10} className="inline ml-0.5 opacity-60" />
                                        </button>
                                    )}
                                    {node.type.includes('image') && (
                                        <>
                                            <span className="flow-node-footer-pill">{aspectRatio}</span>
                                            <span className="flow-node-footer-pill">{quality}</span>
                                        </>
                                    )}
                                    {node.type.includes('video') && (
                                        <>
                                            <span className="flow-node-footer-pill">{aspectRatio}</span>
                                            <span className="flow-node-footer-pill">{quality}</span>
                                            <span className="flow-node-footer-pill">{config.duration ? `${config.duration}s` : '8s'}</span>
                                            <button type="button" className="flow-node-footer-icon-btn" title="Regenerate / Motion settings">
                                                <Repeat size={11} />
                                            </button>
                                        </>
                                    )}
                                </div>

                                {/* Right Quick Action Icons */}
                                <div className="flow-node-footer-right">
                                    {!node.type.includes('audio') && (
                                        <button 
                                            type="button" 
                                            className="flow-node-footer-icon-btn" 
                                            title="Download Output"
                                            onClick={(e) => { e.stopPropagation(); toast.info('Downloading asset...'); }}
                                        >
                                            <Download size={14} />
                                        </button>
                                    )}
                                    <button 
                                        type="button" 
                                        className="flow-node-footer-icon-btn" 
                                        title="Duplicate Node"
                                        onClick={(e) => { e.stopPropagation(); duplicateNode(node.id); }}
                                    >
                                        <Copy size={14} />
                                    </button>
                                    <button 
                                        type="button" 
                                        className="flow-node-footer-icon-btn" 
                                        title="Delete Node"
                                        onClick={(e) => { e.stopPropagation(); deleteNode(node.id); }}
                                    >
                                        <MenuIcon size={14} />
                                    </button>
                                </div>
                            </>
                        ) : (
                            <div className="flow-node-footer-right">
                                <button 
                                    type="button" 
                                    className="flow-node-footer-icon-btn" 
                                    title="Download Final Composition"
                                    onClick={(e) => { e.stopPropagation(); toast.info('Exporting timeline video...'); }}
                                >
                                    <Download size={14} />
                                </button>
                                <button 
                                    type="button" 
                                    className="flow-node-footer-icon-btn" 
                                    title="Delete Composition"
                                    onClick={(e) => { e.stopPropagation(); deleteNode(node.id); }}
                                >
                                    <Trash2 size={14} />
                                </button>
                                <button 
                                    type="button" 
                                    className="flow-node-footer-icon-btn" 
                                    title="More Options"
                                >
                                    <MenuIcon size={14} />
                                </button>
                            </div>
                        )}
                    </div>
                </>
            )}
        </div>
    );
}

