import React, { useRef, useCallback } from 'react';
import useFlowStore from '../state/useFlowStore';
import useFlowUIStore from '../state/useFlowUIStore';
import { SOCKET_COLORS } from '../constants/flowConstants';
import { NODE_REGISTRY } from '../types/nodeTypes';
import { X, Map as MapIcon } from 'lucide-react';
import './Minimap.css';

const MINIMAP_WIDTH = 220;
const MINIMAP_HEIGHT = 140;

export const Minimap = () => {
    const { nodes, viewport, zoomTo } = useFlowStore();
    const { isMinimapVisible, toggleMinimap } = useFlowUIStore();
    const mapRef = useRef<any>(null);

    // Compute bounding box of all nodes
    let minX = -100;
    let minY = -100;
    let maxX = 1600;
    let maxY = 1000;

    nodes.forEach(n => {
        if (n.position.x < minX) minX = n.position.x - 100;
        if (n.position.y < minY) minY = n.position.y - 100;
        if (n.position.x + 340 > maxX) maxX = n.position.x + 440;
        if (n.position.y + 280 > maxY) maxY = n.position.y + 380;
    });

    const graphWidth = maxX - minX;
    const graphHeight = maxY - minY;

    const scaleX = MINIMAP_WIDTH / graphWidth;
    const scaleY = MINIMAP_HEIGHT / graphHeight;
    const scale = Math.min(scaleX, scaleY);

    // Viewport box representation in minimap
    const vpLeft = ((-viewport.x / viewport.zoom) - minX) * scale;
    const vpTop = ((-viewport.y / viewport.zoom) - minY) * scale;
    const vpWidth = (window.innerWidth / viewport.zoom) * scale;
    const vpHeight = (window.innerHeight / viewport.zoom) * scale;

    const handleMinimapInteraction = useCallback((e: any) => {
        if (!mapRef.current) return;
        const rect = mapRef.current.getBoundingClientRect();
        const clickX = e.clientX - rect.left;
        const clickY = e.clientY - rect.top;

        // Convert minimap pixel to world coordinates
        const worldX = minX + clickX / scale;
        const worldY = minY + clickY / scale;

        // Center viewport at this world coordinate
        const targetX = window.innerWidth / 2 - worldX * viewport.zoom;
        const targetY = window.innerHeight / 2 - worldY * viewport.zoom;

        useFlowStore.setState({
            viewport: {
                ...viewport,
                x: Math.round(targetX),
                y: Math.round(targetY)
            }
        });
    }, [minX, minY, scale, viewport]);

    if (!isMinimapVisible) {
        return (
            <button
                className="flow-minimap-toggle-btn"
                onClick={toggleMinimap}
                title="Open Minimap (M)"
            >
                <MapIcon size={16} />
            </button>
        );
    }

    return (
        <div className="flow-minimap-card">
            <div className="flow-minimap-header">
                <span className="flow-minimap-title">
                    <MapIcon size={13} className="inline mr-1" />
                    Navigator ({nodes.length} nodes)
                </span>
                <button
                    className="flow-minimap-close"
                    onClick={toggleMinimap}
                    title="Close Minimap"
                >
                    <X size={13} />
                </button>
            </div>

            <div
                ref={mapRef}
                className="flow-minimap-canvas-area"
                onClick={handleMinimapInteraction}
            >
                <svg width={MINIMAP_WIDTH} height={MINIMAP_HEIGHT}>
                    {/* Render miniature nodes */}
                    {nodes.map(node => {
                        const nodeX = (node.position.x - minX) * scale;
                        const nodeY = (node.position.y - minY) * scale;
                        const nodeW = 340 * scale;
                        const nodeH = 220 * scale;

                        const reg = NODE_REGISTRY[node.type];
                        const cat = reg?.category || 'input';
                        const fill = cat === 'ai' ? '#106876' :
                                     cat === 'processing' ? '#8b5cf6' :
                                     cat === 'logic' ? '#f59e0b' :
                                     cat === 'output' ? '#10b981' : '#64748b';

                        return (
                            <rect
                                key={node.id}
                                x={nodeX}
                                y={nodeY}
                                width={Math.max(4, nodeW)}
                                height={Math.max(3, nodeH)}
                                rx={2}
                                fill={fill}
                                opacity={0.85}
                            />
                        );
                    })}

                    {/* Viewport rectangle indicator */}
                    <rect
                        x={Math.max(0, vpLeft)}
                        y={Math.max(0, vpTop)}
                        width={Math.max(12, Math.min(MINIMAP_WIDTH, vpWidth))}
                        height={Math.max(8, Math.min(MINIMAP_HEIGHT, vpHeight))}
                        rx={3}
                        fill="rgba(16, 104, 118, 0.12)"
                        stroke="#106876"
                        strokeWidth="1.5"
                    />
                </svg>
            </div>
        </div>
    );
};

export default Minimap;
