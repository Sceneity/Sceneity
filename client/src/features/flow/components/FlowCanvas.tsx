import React, { useRef, useState, useCallback, useEffect, useLayoutEffect } from 'react';
import { Sparkles, Plus, LayoutTemplate, Type, Video, Mic, Brain } from 'lucide-react';
import { useFlowStore } from '../state/useFlowStore';
import useSelectionStore from '../state/useSelectionStore';
import useFlowUIStore from '../state/useFlowUIStore';
import { computeBezierPath, computeBezierMidpoint, arePortsCompatible } from '../engine/connections';
import { NODE_REGISTRY, SOCKET_COLORS } from '../types/nodeTypes';
import { FLOW_VIEWPORT } from '../constants/flowConstants';
import NodeRenderer from './nodes/NodeRenderer';
import CanvasCommentNode from './CanvasCommentNode';
import './FlowCanvas.css';

export default function FlowCanvas({ onDoubleClick, isLoading = false }: any) {
    const { 
        nodes, 
        edges, 
        viewport, 
        panBy, 
        zoomTo, 
        addEdge, 
        deleteEdge,
        nodeStates,
        setSelectedNodeId,
        comments = [],
        addComment,
        addNode,
        toggleLibrary,
        toggleTemplates
    } = useFlowStore();

    const {
        selectedNodeIds,
        selectedEdgeId,
        selectEdge,
        clearSelection,
        clearEdgeSelection,
        marquee,
        startMarquee,
        updateMarquee,
        endMarquee,
        selectNodesInMarquee
    } = useSelectionStore();

    const { activeTool, setActiveTool, openContextMenu, isGridVisible } = useFlowUIStore();

    const canvasRef = useRef<any>(null);
    const gridRef = useRef<any>(null);
    const marqueeRef = useRef<any>(null);
    const viewportRef = useRef<any>(null);
    const [isPanning, setIsPanning] = useState(false);
    const panStart = useRef({ x: 0, y: 0 });
    const [dragWire, setDragWire] = useState<any>(null);
    const [, setTick] = useState(0);

    // Synchronize Canvas viewport transform and grid background
    useLayoutEffect(() => {
        if (viewportRef.current) {
            viewportRef.current.style.transform = `translate3d(${viewport.x}px, ${viewport.y}px, 0) scale(${viewport.zoom})`;
        }
        if (gridRef.current) {
            gridRef.current.style.backgroundPosition = `${viewport.x}px ${viewport.y}px`;
            const majorSize = `${240 * viewport.zoom}px`;
            const minorSize = `${48 * viewport.zoom}px`;
            gridRef.current.style.backgroundSize = `${majorSize} ${majorSize}, ${minorSize} ${minorSize}`;
            gridRef.current.style.opacity = viewport.zoom < 0.35 ? String(Math.max(0.3, (viewport.zoom - 0.15) / 0.2)) : '1';
        }
    }, [viewport.x, viewport.y, viewport.zoom, isGridVisible]);

    // Synchronize Marquee box geometry
    useLayoutEffect(() => {
        if (marqueeRef.current && marquee.isActive) {
            marqueeRef.current.style.left = `${Math.min(marquee.startX, marquee.currentX)}px`;
            marqueeRef.current.style.top = `${Math.min(marquee.startY, marquee.currentY)}px`;
            marqueeRef.current.style.width = `${Math.abs(marquee.currentX - marquee.startX)}px`;
            marqueeRef.current.style.height = `${Math.abs(marquee.currentY - marquee.startY)}px`;
        }
    }, [marquee.isActive, marquee.startX, marquee.currentX, marquee.startY, marquee.currentY]);

    // Target viewport and RAF reference for silky smooth mouse wheel zoom animation
    const targetViewportRef = useRef({ zoom: viewport.zoom, x: viewport.x, y: viewport.y });
    const isZoomingRef = useRef(false);
    const zoomRafRef = useRef<any>(null);

    // Keep targetViewportRef in sync with external viewport changes (e.g. pan, fit-to-screen, reset zoom)
    useEffect(() => {
        if (!isZoomingRef.current) {
            targetViewportRef.current = {
                zoom: viewport.zoom,
                x: viewport.x,
                y: viewport.y
            };
        }
    }, [viewport.x, viewport.y, viewport.zoom]);

    // Clean up zoom animation on unmount
    useEffect(() => {
        return () => {
            if (zoomRafRef.current) {
                cancelAnimationFrame(zoomRafRef.current);
            }
        };
    }, []);

    // Fast O(1) node lookup map for ultra-smooth 60fps wire updates during node movement
    const nodesMap = React.useMemo(() => {
        const map = new Map();
        for (let i = 0; i < nodes.length; i++) {
            const n = nodes[i];
            if (n) map.set(n.id, n);
        }
        return map;
    }, [nodes]);

    // Helper to calculate exact canvas coordinates for any port badge
    // 100% mathematically aligned to node cards in local canvas coordinate space,
    // ensuring wires remain dynamically locked to sockets at all zoom levels (0.25x - 2.5x)
    const getPortCoordinates = useCallback((nodeId: any, handleName: any, isOutput: any) => {
        const node = nodesMap.get(nodeId);
        if (!node) return { x: 0, y: 0 };

        const posX = node.position?.x ?? 0;
        const posY = node.position?.y ?? 0;

        // Composition node track input sockets (Multi-track timeline)
        if (node.type === 'output.send_to_project' || node.type === 'composition' || node.type === 'timeline_output') {
            if (handleName === 'video') return { x: posX, y: posY + 258 };
            if (handleName === 'audio') return { x: posX, y: posY + 294 };
            return { x: posX, y: posY + 200 };
        }

        const def: Record<string, any> = NODE_REGISTRY[node.type] || {};
        const ports = isOutput ? (def.outputs || {}) : (def.inputs || {});
        const portKeys = Object.keys(ports);
        const index = portKeys.indexOf(handleName);
        const total = portKeys.length;

        // BaseNode card is exactly 330px wide
        // Left input socket center: posX + 0 (socket container left: -11px, 22px badge center = 0)
        // Right output socket center: posX + 330 (socket container right: -11px, 22px badge center = 330)
        const x = isOutput ? posX + 330 : posX;

        let yOffset = 86; // default fallback center (75px top + 11px radius)
        if (isOutput) {
            if (handleName === 'image' || handleName === 'video') {
                yOffset = 96; // 85px top + 11px radius
            } else if (handleName === 'audio') {
                yOffset = 51; // 40px top + 11px radius
            } else if (index >= 0) {
                yOffset = total === 1 ? 86 : (50 + index * 36 + 11);
            }
        } else {
            if (handleName === 'image') {
                yOffset = 96; // 85px top + 11px radius
            } else if (handleName === 'prompt' || handleName === 'text') {
                yOffset = 236; // 225px top + 11px radius
            } else if (index >= 0) {
                yOffset = total === 1 ? 86 : (50 + index * 36 + 11);
            }
        }

        return { x, y: posY + yOffset };
    }, [nodesMap]);

    // Canvas background mouse down -> Start panning, box selection, or drop comment
    const handleCanvasMouseDown = (e: any) => {
        const isCanvasBg = e.target === canvasRef.current ||
                           e.target.classList.contains('flow-canvas-dot-grid') ||
                           e.target.classList.contains('flow-canvas-grid') ||
                           e.target.classList.contains('flow-canvas-viewport');

        if (!isCanvasBg) return;

        // Cancel any active zoom animation so interaction is instant
        if (zoomRafRef.current) {
            cancelAnimationFrame(zoomRafRef.current);
            zoomRafRef.current = null;
            isZoomingRef.current = false;
            targetViewportRef.current = { ...viewport };
        }

        // Middle click -> start panning
        if (e.button === 1) {
            e.preventDefault();
            setIsPanning(true);
            panStart.current = { x: e.clientX, y: e.clientY };
            return;
        }

        // Right click -> open context menu
        if (e.button === 2) {
            e.preventDefault();
            openContextMenu({ x: e.clientX, y: e.clientY, type: 'canvas' });
            return;
        }

        if (e.button === 0) {
            clearEdgeSelection();

            // Comment tool -> Drop a comment pin / sticky note at canvas coordinates
            if (activeTool === 'comment') {
                const rect = canvasRef.current?.getBoundingClientRect() || { left: 0, top: 0 };
                const canvasX = (e.clientX - rect.left - viewport.x) / viewport.zoom;
                const canvasY = (e.clientY - rect.top - viewport.y) / viewport.zoom;
                addComment({ x: Math.round(canvasX), y: Math.round(canvasY), text: '' });
                setActiveTool('select');
                return;
            }

            // Hand tool or Space key -> Pan canvas
            if (activeTool === 'hand' || e.spaceKey) {
                setIsPanning(true);
                panStart.current = { x: e.clientX, y: e.clientY };
            } else {
                // Select tool -> Start marquee selection
                if (!e.shiftKey && !e.ctrlKey && !e.metaKey) {
                    clearSelection();
                    setSelectedNodeId(null);
                }
                startMarquee(e.clientX, e.clientY);
            }
        }
    };

    // Canvas mouse move -> pan, marquee, or drag connecting wire
    const handleCanvasMouseMove = useCallback((e: any) => {
        if (isPanning) {
            const dx = e.clientX - panStart.current.x;
            const dy = e.clientY - panStart.current.y;
            panStart.current = { x: e.clientX, y: e.clientY };
            panBy(dx, dy);
        } else if (marquee.isActive) {
            updateMarquee(e.clientX, e.clientY);
        } else if (dragWire) {
            const canvasEl = canvasRef.current;
            const rect = canvasEl?.getBoundingClientRect() || { left: 0, top: 0 };
            let canvasX = (e.clientX - rect.left - viewport.x) / viewport.zoom;
            let canvasY = (e.clientY - rect.top - viewport.y) / viewport.zoom;

            // Magnetic snap to compatible input socket within 24px
            const elemUnderMouse = document.elementFromPoint(e.clientX, e.clientY);
            let targetPort = elemUnderMouse?.closest('.flow-port-badge-wrapper.input');

            if (!targetPort && canvasEl) {
                const inputBadges = canvasEl.querySelectorAll('.flow-port-badge-wrapper.input');
                let closestDist = 24;
                inputBadges.forEach( (badge: any) => {
                    const bRect = badge.getBoundingClientRect();
                    const bCenterX = bRect.left + bRect.width / 2;
                    const bCenterY = bRect.top + bRect.height / 2;
                    const dist = Math.hypot(e.clientX - bCenterX, e.clientY - bCenterY);
                    if (dist < closestDist) {
                        closestDist = dist;
                        targetPort = badge;
                    }
                });
            }

            if (targetPort && targetPort.getAttribute('data-node-id') !== dragWire.source) {
                const targetNodeId = targetPort.getAttribute('data-node-id');
                const targetHandle = targetPort.getAttribute('data-handle');
                const targetType = targetPort.getAttribute('data-type');
                if (arePortsCompatible(dragWire.sourceType, targetType ?? undefined)) {
                    const targetCoords = getPortCoordinates(targetNodeId, targetHandle, false);
                    canvasX = targetCoords.x;
                    canvasY = targetCoords.y;
                }
            }

            setDragWire( (prev: any) => prev ? { ...prev, currentX: canvasX, currentY: canvasY } : null);
        }
    }, [isPanning, marquee.isActive, dragWire, panBy, viewport, updateMarquee, getPortCoordinates]);

    // Canvas mouse up -> end pan, finish marquee, or complete wire connection
    const handleCanvasMouseUp = useCallback((e: any) => {
        if (isPanning) {
            setIsPanning(false);
        }

        if (marquee.isActive) {
            selectNodesInMarquee(nodes, viewport);
            endMarquee();
        }

        if (dragWire) {
            const canvasEl = canvasRef.current;
            const elem = document.elementFromPoint(e.clientX, e.clientY);
            let portRow = elem?.closest('.flow-port-badge-wrapper.input');

            // Proximity snap within canvas coordinate space (scaled by zoom) if released near input badge
            if (!portRow && canvasEl) {
                const inputBadges = canvasEl.querySelectorAll('.flow-port-badge-wrapper.input');
                let closestDist = 32;
                inputBadges.forEach( (badge: any) => {
                    const bRect = badge.getBoundingClientRect();
                    const bCenterX = bRect.left + bRect.width / 2;
                    const bCenterY = bRect.top + bRect.height / 2;
                    const dist = Math.hypot(e.clientX - bCenterX, e.clientY - bCenterY);
                    if (dist < closestDist) {
                        closestDist = dist;
                        portRow = badge;
                    }
                });
            }

            if (portRow) {
                const targetNodeId = portRow.getAttribute('data-node-id');
                const targetHandle = portRow.getAttribute('data-handle');
                const targetType = portRow.getAttribute('data-type');

                if (targetNodeId && targetNodeId !== dragWire.source) {
                    if (arePortsCompatible(dragWire.sourceType, targetType ?? undefined)) {
                        addEdge({
                            source: dragWire.source,
                            sourceHandle: dragWire.sourceHandle,
                            target: targetNodeId,
                            targetHandle,
                            sourceType: dragWire.sourceType,
                            targetType
                        });
                    }
                }
            }
            setDragWire(null);
        }
    }, [isPanning, marquee.isActive, dragWire, nodes, viewport, selectNodesInMarquee, endMarquee, addEdge]);

    // Smooth mouse wheel handling:
    // - Default wheel: vertical pan
    // - Shift + wheel: horizontal pan
    // - Horizontal wheel / tilt: horizontal pan
    // - Ctrl / Cmd / Alt + wheel (or trackpad pinch): smooth cursor-invariant zoom
    const handleWheel = useCallback((e: any) => {
        e.preventDefault();
        const canvasEl = canvasRef.current;
        if (!canvasEl) return;

        const isZoomGesture = e.ctrlKey || e.metaKey || e.altKey;

        if (isZoomGesture) {
            const rect = canvasEl.getBoundingClientRect();
            const mousePoint = {
                x: e.clientX - rect.left,
                y: e.clientY - rect.top
            };

            // Normalize wheel delta across various input hardware & browsers
            let delta = e.deltaY;
            if (e.deltaMode === 1) {
                // Line mode (e.g. notched mouse wheels on Windows/Firefox)
                delta *= 24;
            } else if (e.deltaMode === 2) {
                // Page mode
                delta *= 300;
            }

            // Clamp per-event delta to prevent abrupt zoom jumps on fast flicks
            delta = Math.max(-100, Math.min(100, delta));

            // Smooth multiplicative factor: scroll down (delta > 0) zooms out (< 1), scroll up zooms in (> 1)
            const zoomFactor = Math.exp(-delta * 0.0015);

            const currentTarget = targetViewportRef.current;
            const nextTargetZoom = Math.min(
                FLOW_VIEWPORT.MAX_ZOOM,
                Math.max(FLOW_VIEWPORT.MIN_ZOOM, currentTarget.zoom * zoomFactor)
            );

            // Keep the exact canvas coordinate under the mouse cursor stationary
            const scaleRatio = nextTargetZoom / currentTarget.zoom;
            const nextTargetX = mousePoint.x - (mousePoint.x - currentTarget.x) * scaleRatio;
            const nextTargetY = mousePoint.y - (mousePoint.y - currentTarget.y) * scaleRatio;

            targetViewportRef.current = {
                zoom: nextTargetZoom,
                x: nextTargetX,
                y: nextTargetY
            };

            // Start requestAnimationFrame lerp animation if not already looping
            if (!isZoomingRef.current) {
                isZoomingRef.current = true;

                const animate = () => {
                    const current = useFlowStore.getState().viewport;
                    const target = targetViewportRef.current;

                    const diffZ = target.zoom - current.zoom;
                    const diffX = target.x - current.x;
                    const diffY = target.y - current.y;

                    // Stop condition: viewport is close enough to target
                    if (Math.abs(diffZ) < 0.0008 && Math.abs(diffX) < 0.15 && Math.abs(diffY) < 0.15) {
                        useFlowStore.getState().setViewport({
                            zoom: Number(target.zoom.toFixed(4)),
                            x: Math.round(target.x * 10) / 10,
                            y: Math.round(target.y * 10) / 10
                        });
                        isZoomingRef.current = false;
                        zoomRafRef.current = null;
                        return;
                    }

                    // Damping factor: 0.22 gives instant, crisp responsiveness with buttery smooth settling
                    const factor = 0.22;
                    const nextZoom = current.zoom + diffZ * factor;
                    const nextX = current.x + diffX * factor;
                    const nextY = current.y + diffY * factor;

                    useFlowStore.getState().setViewport({
                        zoom: nextZoom,
                        x: nextX,
                        y: nextY
                    });

                    zoomRafRef.current = requestAnimationFrame(animate);
                };

                zoomRafRef.current = requestAnimationFrame(animate);
            }
        } else {
            // Normal mouse wheel: vertical & horizontal canvas panning
            let dx = e.deltaX;
            let dy = e.deltaY;

            // Line mode normalization (notched wheels on Windows/Firefox)
            if (e.deltaMode === 1) {
                dx *= 24;
                dy *= 24;
            } else if (e.deltaMode === 2) {
                dx *= 300;
                dy *= 300;
            }

            // Shift key + vertical wheel -> horizontal scrolling
            if (e.shiftKey && !dx && dy) {
                dx = dy;
                dy = 0;
            }

            // Cancel any active zoom lerp animation so pan is instant and responsive
            if (zoomRafRef.current) {
                cancelAnimationFrame(zoomRafRef.current);
                zoomRafRef.current = null;
                isZoomingRef.current = false;
            }

            // Pan canvas viewport
            panBy(-dx, -dy);
            targetViewportRef.current = { ...useFlowStore.getState().viewport };
        }
    }, [panBy]);

    // Connect wire start
    const handleStartConnect = useCallback(({ source, sourceHandle, sourceType }: any) => {
        const start = getPortCoordinates(source, sourceHandle, true);
        setDragWire({
            source,
            sourceHandle,
            sourceType,
            startX: start.x,
            startY: start.y,
            currentX: start.x,
            currentY: start.y
        });
    }, [getPortCoordinates]);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        canvas.addEventListener('wheel', handleWheel, { passive: false });
        return () => canvas.removeEventListener('wheel', handleWheel);
    }, [handleWheel]);

    // Touch gesture state for mobile/tablet pinch zoom, pan & wire connecting
    const touchState = useRef({
        isPanning: false,
        lastX: 0,
        lastY: 0,
        initialDist: 0,
        initialZoom: 1
    });

    const handleCanvasTouchStart = (e: any) => {
        if (dragWire) return;

        const isCanvasBg = e.target === canvasRef.current ||
                           e.target.classList.contains('flow-canvas-dot-grid') ||
                           e.target.classList.contains('flow-canvas-grid') ||
                           e.target.classList.contains('flow-canvas-viewport');

        if (zoomRafRef.current) {
            cancelAnimationFrame(zoomRafRef.current);
            zoomRafRef.current = null;
            isZoomingRef.current = false;
        }

        if (e.touches.length === 1) {
            // Comment tool on mobile touch -> drop comment pin
            if (activeTool === 'comment' && isCanvasBg) {
                const t = e.touches[0];
                const rect = canvasRef.current?.getBoundingClientRect() || { left: 0, top: 0 };
                const canvasX = (t.clientX - rect.left - viewport.x) / viewport.zoom;
                const canvasY = (t.clientY - rect.top - viewport.y) / viewport.zoom;
                addComment({ x: Math.round(canvasX), y: Math.round(canvasY), text: '' });
                setActiveTool('select');
                return;
            }

            if (!isCanvasBg && activeTool !== 'hand') return;

            const t = e.touches[0];
            touchState.current = {
                isPanning: true,
                lastX: t.clientX,
                lastY: t.clientY,
                initialDist: 0,
                initialZoom: viewport.zoom
            };
            setIsPanning(true);
        } else if (e.touches.length === 2) {
            const t1 = e.touches[0];
            const t2 = e.touches[1];
            const dist = Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY);
            touchState.current = {
                isPanning: true,
                lastX: (t1.clientX + t2.clientX) / 2,
                lastY: (t1.clientY + t2.clientY) / 2,
                initialDist: dist,
                initialZoom: viewport.zoom
            };
            setIsPanning(true);
        }
    };

    const handleCanvasTouchMove = (e: any) => {
        // 1. Touch wire dragging (from socket)
        if (dragWire && e.touches.length === 1) {
            const t = e.touches[0];
            const canvasEl = canvasRef.current;
            const rect = canvasEl?.getBoundingClientRect() || { left: 0, top: 0 };
            let canvasX = (t.clientX - rect.left - viewport.x) / viewport.zoom;
            let canvasY = (t.clientY - rect.top - viewport.y) / viewport.zoom;

            const elemUnderTouch = document.elementFromPoint(t.clientX, t.clientY);
            let targetPort = elemUnderTouch?.closest('.flow-port-badge-wrapper.input');

            if (!targetPort && canvasEl) {
                const inputBadges = canvasEl.querySelectorAll('.flow-port-badge-wrapper.input');
                let closestDist = 32;
                inputBadges.forEach( (badge: any) => {
                    const bRect = badge.getBoundingClientRect();
                    const bCenterX = bRect.left + bRect.width / 2;
                    const bCenterY = bRect.top + bRect.height / 2;
                    const dist = Math.hypot(t.clientX - bCenterX, t.clientY - bCenterY);
                    if (dist < closestDist) {
                        closestDist = dist;
                        targetPort = badge;
                    }
                });
            }

            if (targetPort && targetPort.getAttribute('data-node-id') !== dragWire.source) {
                const targetNodeId = targetPort.getAttribute('data-node-id');
                const targetHandle = targetPort.getAttribute('data-handle');
                const targetType = targetPort.getAttribute('data-type');
                if (arePortsCompatible(dragWire.sourceType, targetType ?? undefined)) {
                    const snapCoords = getPortCoordinates(targetNodeId, targetHandle, false);
                    if (snapCoords) {
                        canvasX = snapCoords.x;
                        canvasY = snapCoords.y;
                    }
                }
            }

            setDragWire( (prev: any) => prev ? { ...prev, currentX: canvasX, currentY: canvasY } : null);
            return;
        }

        // 2. Canvas panning / pinch zooming
        if (!touchState.current.isPanning) return;

        if (e.touches.length === 1) {
            const t = e.touches[0];
            const dx = t.clientX - touchState.current.lastX;
            const dy = t.clientY - touchState.current.lastY;
            touchState.current.lastX = t.clientX;
            touchState.current.lastY = t.clientY;
            panBy(dx, dy);
        } else if (e.touches.length === 2) {
            const t1 = e.touches[0];
            const t2 = e.touches[1];
            const newDist = Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY);
            const currentCenter = {
                x: (t1.clientX + t2.clientX) / 2,
                y: (t1.clientY + t2.clientY) / 2
            };

            const dx = currentCenter.x - touchState.current.lastX;
            const dy = currentCenter.y - touchState.current.lastY;
            touchState.current.lastX = currentCenter.x;
            touchState.current.lastY = currentCenter.y;
            if (Math.abs(dx) > 0.5 || Math.abs(dy) > 0.5) {
                panBy(dx, dy);
            }

            if (touchState.current.initialDist > 0) {
                const scale = newDist / touchState.current.initialDist;
                const canvasEl = canvasRef.current;
                const rect = canvasEl?.getBoundingClientRect() || { left: 0, top: 0 };
                const centerPoint = {
                    x: currentCenter.x - rect.left,
                    y: currentCenter.y - rect.top
                };

                const targetZoom = Math.min(
                    FLOW_VIEWPORT.MAX_ZOOM,
                    Math.max(FLOW_VIEWPORT.MIN_ZOOM, touchState.current.initialZoom * scale)
                );

                zoomTo(targetZoom, centerPoint);
            }
        }
    };

    const handleCanvasTouchEnd = (e: any) => {
        // Complete wire connection if dragWire active
        if (dragWire) {
            const canvasEl = canvasRef.current;
            const lastT = e.changedTouches?.[0];
            if (lastT) {
                const elem = document.elementFromPoint(lastT.clientX, lastT.clientY);
                let portRow = elem?.closest('.flow-port-badge-wrapper.input');

                if (!portRow && canvasEl) {
                    const inputBadges = canvasEl.querySelectorAll('.flow-port-badge-wrapper.input');
                    let closestDist = 36;
                    inputBadges.forEach( (badge: any) => {
                        const bRect = badge.getBoundingClientRect();
                        const bCenterX = bRect.left + bRect.width / 2;
                        const bCenterY = bRect.top + bRect.height / 2;
                        const dist = Math.hypot(lastT.clientX - bCenterX, lastT.clientY - bCenterY);
                        if (dist < closestDist) {
                            closestDist = dist;
                            portRow = badge;
                        }
                    });
                }

                if (portRow) {
                    const targetNodeId = portRow.getAttribute('data-node-id');
                    const targetHandle = portRow.getAttribute('data-handle');
                    const targetType = portRow.getAttribute('data-type');

                    if (targetNodeId && targetNodeId !== dragWire.source) {
                        if (arePortsCompatible(dragWire.sourceType, targetType ?? undefined)) {
                            addEdge({
                                source: dragWire.source,
                                sourceHandle: dragWire.sourceHandle,
                                target: targetNodeId,
                                targetHandle,
                                sourceType: dragWire.sourceType,
                                targetType
                            });
                        }
                    }
                }
            }
            setDragWire(null);
        }

        if (e.touches.length === 0) {
            touchState.current.isPanning = false;
            setIsPanning(false);
        } else if (e.touches.length === 1) {
            const t = e.touches[0];
            touchState.current.lastX = t.clientX;
            touchState.current.lastY = t.clientY;
            touchState.current.initialDist = 0;
        }
    };

    // Prevent native browser context menu on canvas
    const handleContextMenu = (e: any) => {
        e.preventDefault();
    };

    return (
        <div 
            ref={canvasRef}
            className={`flow-canvas-wrapper ${isPanning ? 'is-panning' : ''} ${activeTool === 'hand' ? 'tool-hand' : ''} ${dragWire ? 'is-connecting' : ''}`}
            onMouseDown={handleCanvasMouseDown}
            onMouseMove={handleCanvasMouseMove}
            onMouseUp={handleCanvasMouseUp}
            onTouchStart={handleCanvasTouchStart}
            onTouchMove={handleCanvasTouchMove}
            onTouchEnd={handleCanvasTouchEnd}
            onTouchCancel={handleCanvasTouchEnd}
            onContextMenu={handleContextMenu}
            onDoubleClick={onDoubleClick}
        >
            {/* Infinite Crisp Dot Grid Background Layer */}
            {isGridVisible && (
                <div 
                    ref={gridRef}
                    className="flow-canvas-dot-grid"
                />
            )}

            {/* Rubber-band Marquee Selection Box Overlay */}
            {marquee.isActive && (
                <div 
                    ref={marqueeRef}
                    className="flow-canvas-marquee-box"
                />
            )}

            {/* Viewport Layer with CSS matrix transform */}
            <div 
                ref={viewportRef}
                className="flow-canvas-viewport"
            >
                {/* SVG Connecting Wires Layer */}
                <svg className="flow-svg-layer">
                    <defs>
                        <filter id="wire-glow" x="-20%" y="-20%" width="140%" height="140%">
                            <feGaussianBlur stdDeviation="3" result="glow" />
                            <feComposite in="SourceGraphic" in2="glow" operator="over" />
                        </filter>

                        {/* Directional Arrowheads matching socket types */}
                        {Object.entries(SOCKET_COLORS).map(([type, color]) => (
                            <marker
                                key={`arrow-${type}`}
                                id={`arrow-${type}`}
                                viewBox="0 0 10 10"
                                refX="8"
                                refY="5"
                                markerWidth="5"
                                markerHeight="5"
                                orient="auto"
                            >
                                <path d="M 1 2 L 7 5 L 1 8 z" fill={color} />
                            </marker>
                        ))}
                        <marker
                            id="arrow-selected"
                            viewBox="0 0 10 10"
                            refX="8"
                            refY="5"
                            markerWidth="6"
                            markerHeight="6"
                            orient="auto"
                        >
                            <path d="M 1 2 L 7 5 L 1 8 z" fill="#106876" />
                        </marker>
                    </defs>

                    {/* Rendered Existing Edges */}
                    {edges.map((edge) => {
                        const start = getPortCoordinates(edge.source, edge.sourceHandle, true);
                        const end = getPortCoordinates(edge.target, edge.targetHandle, false);
                        const pathData = computeBezierPath(start.x, start.y, end.x, end.y);
                        const midpoint = computeBezierMidpoint(start.x, start.y, end.x, end.y);
                        const wireColor = SOCKET_COLORS[edge.sourceType] || '#106876';
                        const isSourceRunning = nodeStates[edge.source]?.status === 'RUNNING';
                        const isWireSelected = selectedEdgeId === edge.id;

                        return (
                            <g key={edge.id} className="flow-wire-group">
                                {/* Invisible wider hit area for easy clicking */}
                                <path 
                                    d={pathData} 
                                    className="flow-wire-hitbox"
                                    onClick={(e) => { 
                                        e.stopPropagation(); 
                                        selectEdge(edge.id); 
                                    }}
                                    onDoubleClick={(e) => {
                                        e.stopPropagation();
                                        deleteEdge(edge.id);
                                    }}
                                    onContextMenu={(e) => {
                                        e.preventDefault();
                                        e.stopPropagation();
                                        selectEdge(edge.id);
                                        openContextMenu({ x: e.clientX, y: e.clientY, type: 'edge', targetId: edge.id });
                                    }}
                                />

                                {/* Visible Styled Wire */}
                                <path 
                                    d={pathData} 
                                    className={`flow-wire ${isSourceRunning ? 'active-run' : ''} ${isWireSelected ? 'selected-wire' : ''}`}
                                    stroke={isWireSelected ? '#106876' : wireColor}
                                    markerEnd={isWireSelected ? 'url(#arrow-selected)' : `url(#arrow-${edge.sourceType || 'any'})`}
                                    onClick={(e) => { 
                                        e.stopPropagation(); 
                                        selectEdge(edge.id); 
                                    }}
                                    onDoubleClick={(e) => {
                                        e.stopPropagation();
                                        deleteEdge(edge.id);
                                    }}
                                    onContextMenu={(e) => {
                                        e.preventDefault();
                                        e.stopPropagation();
                                        selectEdge(edge.id);
                                        openContextMenu({ x: e.clientX, y: e.clientY, type: 'edge', targetId: edge.id });
                                    }}
                                >
                                    <title>Click to select, Double-click to delete</title>
                                </path>

                                {/* Terminal Anchor Caps */}
                                <circle cx={start.x} cy={start.y} r="3.5" fill={isWireSelected ? '#106876' : wireColor} stroke="#ffffff" strokeWidth="1" className="flow-wire-terminal-cap" />
                                <circle cx={end.x} cy={end.y} r="3.5" fill={isWireSelected ? '#106876' : wireColor} stroke="#ffffff" strokeWidth="1" className="flow-wire-terminal-cap" />

                                {/* Execution Particle Flow during node running */}
                                {isSourceRunning && (
                                    <circle r="3.5" fill="#ffffff" filter="drop-shadow(0 0 5px #ffffff)">
                                        <animateMotion
                                            path={pathData}
                                            dur="1.2s"
                                            repeatCount="indefinite"
                                        />
                                    </circle>
                                )}

                                {/* Interactive Midpoint Delete Badge when wire is selected */}
                                {isWireSelected && (
                                    <g 
                                        className="flow-wire-delete-badge"
                                        transform={`translate(${midpoint.x}, ${midpoint.y})`}
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            deleteEdge(edge.id);
                                        }}
                                    >
                                        <circle r="10" fill="#ef4444" stroke="#ffffff" strokeWidth="2" filter="drop-shadow(0 2px 4px rgba(0,0,0,0.25))" />
                                        <line x1="-3.5" y1="-3.5" x2="3.5" y2="3.5" stroke="#ffffff" strokeWidth="1.8" strokeLinecap="round" />
                                        <line x1="3.5" y1="-3.5" x2="-3.5" y2="3.5" stroke="#ffffff" strokeWidth="1.8" strokeLinecap="round" />
                                        <title>Delete connection</title>
                                    </g>
                                )}
                            </g>
                        );
                    })}

                    {/* Active Dragging Wire */}
                    {dragWire && (
                        <g className="flow-drag-wire-group">
                            <path 
                                d={computeBezierPath(dragWire.startX, dragWire.startY, dragWire.currentX, dragWire.currentY)}
                                className="flow-wire-drag"
                                stroke={SOCKET_COLORS[dragWire.sourceType] || '#106876'}
                                markerEnd={`url(#arrow-${dragWire.sourceType || 'any'})`}
                            />
                            <circle cx={dragWire.startX} cy={dragWire.startY} r="3.5" fill={SOCKET_COLORS[dragWire.sourceType] || '#106876'} />
                            <circle cx={dragWire.currentX} cy={dragWire.currentY} r="4" fill={SOCKET_COLORS[dragWire.sourceType] || '#106876'} opacity="0.8" />
                        </g>
                    )}
                </svg>

                {/* Render Nodes */}
                {nodes.map((node) => (
                    <NodeRenderer 
                        key={node.id} 
                        node={node} 
                        onStartConnect={handleStartConnect} 
                    />
                ))}

                {/* Render Canvas Sticky Notes & Comments */}
                {comments && comments.map((comment) => (
                    <CanvasCommentNode
                        key={comment.id}
                        comment={comment}
                        viewport={viewport}
                    />
                ))}
            </div>

            {/* Dynamic Empty Canvas Call to Action (Only shown when not loading) */}
            {!isLoading && nodes.length === 0 && (
                <div className="flow-canvas-empty-overlay">
                    <div className="flow-canvas-empty-card" onClick={(e) => e.stopPropagation()}>
                        <div className="flow-canvas-empty-badge">
                            <Sparkles size={13} className="text-[#106876]" />
                            <span>Visual AI Workflow</span>
                        </div>
                        <h2 className="flow-canvas-empty-heading">Build Your AI Workflow</h2>
                        <p className="flow-canvas-empty-subtext">
                            Connect text, image, video, and audio generation nodes into automated production pipelines.
                        </p>
                        <div className="flow-canvas-empty-btn-group">
                            <button
                                type="button"
                                className="flow-canvas-empty-btn primary"
                                onClick={() => toggleLibrary()}
                            >
                                <Plus size={14} />
                                <span>Add Node</span>
                            </button>
                            <button
                                type="button"
                                className="flow-canvas-empty-btn secondary"
                                onClick={() => toggleTemplates()}
                            >
                                <LayoutTemplate size={14} />
                                <span>Browse Templates</span>
                            </button>
                        </div>

                        {/* Quick dynamic node spawners */}
                        <div className="flow-canvas-quick-chips">
                            <span className="flow-canvas-quick-chips-label">Quick add dynamic nodes:</span>
                            <div className="flow-canvas-chips-grid">
                                <button
                                    type="button"
                                    className="flow-canvas-chip"
                                    onClick={() => addNode('text.input', { x: 200, y: 180 })}
                                    title="Add dynamic Prompt Input node"
                                >
                                    <Type size={12} className="text-slate-500" />
                                    <span>Prompt</span>
                                </button>
                                <button
                                    type="button"
                                    className="flow-canvas-chip"
                                    onClick={() => addNode('image.generate', { x: 550, y: 180 })}
                                    title="Add dynamic AI Image Generator node"
                                >
                                    <Sparkles size={12} className="text-sky-500" />
                                    <span>Image Gen</span>
                                </button>
                                <button
                                    type="button"
                                    className="flow-canvas-chip"
                                    onClick={() => addNode('video.generate', { x: 550, y: 180 })}
                                    title="Add dynamic AI Video Generator node"
                                >
                                    <Video size={12} className="text-purple-500" />
                                    <span>Video Gen</span>
                                </button>
                                <button
                                    type="button"
                                    className="flow-canvas-chip"
                                    onClick={() => addNode('audio.generate', { x: 550, y: 380 })}
                                    title="Add dynamic AI Voice / TTS node"
                                >
                                    <Mic size={12} className="text-pink-500" />
                                    <span>Voice / Audio</span>
                                </button>
                                <button
                                    type="button"
                                    className="flow-canvas-chip"
                                    onClick={() => addNode('agent.ai_director', { x: 200, y: 180 })}
                                    title="Add dynamic AI Director Agent node"
                                >
                                    <Brain size={12} className="text-[#106876]" />
                                    <span>AI Director</span>
                                </button>
                            </div>
                        </div>

                        <div className="flow-canvas-empty-shortcuts">
                            <span>Double-click anywhere or press <kbd className="px-1.5 py-0.5 bg-slate-100 border border-slate-200 rounded text-[10px] font-mono text-slate-700">Space</kbd> to quick-add, or use AI Copilot below</span>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
