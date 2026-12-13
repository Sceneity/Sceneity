import React, { useLayoutEffect, useRef } from 'react';
import { Minimize2, Maximize2, X, GripHorizontal } from 'lucide-react';
import { useFlowStore } from '../state/useFlowStore';
import './GroupOverlay.css';

/**
 * Individual Group Box overlay with DOM geometry synchronization
 */
function GroupItem({ group, groupNodes, updateGroupName, toggleGroupCollapse, dissolveGroup }: any) {
    const itemRef = useRef<any>(null);

    const minX = Math.min(...groupNodes.map( (n: any) => n.position.x)) - 20;
    const minY = Math.min(...groupNodes.map( (n: any) => n.position.y)) - 40;
    const maxX = Math.max(...groupNodes.map( (n: any) => n.position.x)) + 350; // 330 card width + 20 padding
    const maxY = Math.max(...groupNodes.map( (n: any) => n.position.y)) + 320; // estimated node height + padding

    const width = maxX - minX;
    const height = group.isCollapsed ? 52 : maxY - minY;

    useLayoutEffect(() => {
        if (itemRef.current) {
            itemRef.current.style.left = `${minX}px`;
            itemRef.current.style.top = `${minY}px`;
            itemRef.current.style.width = `${width}px`;
            itemRef.current.style.height = `${height}px`;
            itemRef.current.style.setProperty('--group-color', group.color || '#106876');
            itemRef.current.style.setProperty('--group-border-color', `${group.color || '#106876'}40`);
            itemRef.current.style.setProperty('--group-bg-color', `${group.color || '#106876'}06`);
            itemRef.current.style.setProperty('--group-header-bg', `${group.color || '#106876'}12`);
            itemRef.current.style.setProperty('--group-header-border', `${group.color || '#106876'}20`);
        }
    }, [minX, minY, width, height, group.color]);

    return (
        <div
            ref={itemRef}
            className="flow-group-overlay"
        >
                        {/* Group Header Label */}
                        <div className="flow-group-header">
                            <div className="flow-group-header-left">
                                <GripHorizontal size={12} className="flow-group-grip-icon" />
                                <span
                                    className="flow-group-name"
                                    contentEditable
                                    suppressContentEditableWarning
                                    onBlur={(e) => updateGroupName(group.id, e.target.textContent?.trim() || 'Group')}
                                >
                                    {group.name}
                                </span>
                                <span className="flow-group-count">
                                    ({groupNodes.length} nodes)
                                </span>
                            </div>
                            <div className="flow-group-header-actions">
                                <button
                                    type="button"
                                    className="flow-group-action-btn"
                                    onClick={() => toggleGroupCollapse(group.id)}
                                    title={group.isCollapsed ? 'Expand group' : 'Collapse group'}
                                >
                                    {group.isCollapsed ? <Maximize2 size={12} /> : <Minimize2 size={12} />}
                                </button>
                                <button
                                    type="button"
                                    className="flow-group-action-btn dissolve"
                                    onClick={() => dissolveGroup(group.id)}
                                    title="Dissolve group"
                                >
                                    <X size={12} />
                                </button>
                            </div>
                        </div>
                    </div>
    );
}

export default function GroupOverlay() {
    const { nodes, groups, toggleGroupCollapse, dissolveGroup, updateGroupName } = useFlowStore();

    if (!groups || groups.length === 0) return null;

    return (
        <>
            {groups.map(group => {
                const groupNodes = nodes.filter(n => group.nodeIds.includes(n.id));
                if (groupNodes.length === 0) return null;

                return (
                    <GroupItem
                        key={group.id}
                        group={group}
                        groupNodes={groupNodes}
                        updateGroupName={updateGroupName}
                        toggleGroupCollapse={toggleGroupCollapse}
                        dissolveGroup={dissolveGroup}
                    />
                );
            })}
        </>
    );
}
