import { create } from 'zustand';
import {
    NODE_REGISTRY,
    type DraggingEdge,
    type ExecutionLogEntry,
    type FlowComment,
    type FlowEdge,
    type FlowGroup,
    type FlowNode,
    type FlowPosition,
    type FlowSnapshot,
    type FlowViewport,
    type NodeExecutionState,
    type RunStatus,
} from '../types/nodeTypes';
import { exportFlowToFile, deserializeFlow } from '../utils/flowSerializer';
import { toggleFlowDrawer, closeAllFlowDrawers } from '../utils/flowDrawerManager';
import useSelectionStore from './useSelectionStore';
import { toast } from 'react-toastify';

export interface FlowVariableEntry {
    value: any;
    type?: string;
    description?: string;
}

export interface FlowUpdatePayload {
    id?: string | null;
    flowId?: string | null;
    name?: string;
    flowName?: string;
    description?: string;
    category?: string;
    current_version?: number;
    currentVersion?: number;
    nodes?: FlowNode[];
    edges?: FlowEdge[];
    viewport?: FlowViewport;
    variables?: Record<string, FlowVariableEntry | any>;
    comments?: Partial<FlowComment>[];
    metadata?: { comments?: Partial<FlowComment>[]; [key: string]: any };
    isDirty?: boolean;
    selectedNodeId?: string | null;
    past?: FlowSnapshot[];
    future?: FlowSnapshot[];
    [key: string]: any;
}

export interface FlowStoreState {
    // Flow Metadata
    flowId: string | null;
    flowName: string;
    flowDescription: string;
    category: string;
    currentVersion: number;
    isDirty: boolean;
    isSaving: boolean;

    // Graph Elements
    nodes: FlowNode[];
    edges: FlowEdge[];
    viewport: FlowViewport;
    variables: Record<string, FlowVariableEntry | any>;
    comments: FlowComment[];
    groups: FlowGroup[];

    // History for Undo/Redo
    past: FlowSnapshot[];
    future: FlowSnapshot[];

    // Canvas Interaction State
    selectedNodeId: string | null;
    selectedEdgeId: string | null;
    draggingEdge: DraggingEdge | null;
    isLibraryOpen: boolean;
    isInspectorOpen: boolean;
    isTemplateDrawerOpen: boolean;
    isRunHistoryOpen: boolean;
    isExecutionPanelOpen: boolean;

    // Execution State
    activeRunId: string | null;
    runStatus: RunStatus;
    nodeStates: Record<string, NodeExecutionState>;
    executionLogs: ExecutionLogEntry[];

    // Actions
    setFlow: (flowUpdate?: FlowUpdatePayload) => void;
    setNodes: (nodesOrUpdater: FlowNode[] | ((prev: FlowNode[]) => FlowNode[])) => void;
    setEdges: (edgesOrUpdater: FlowEdge[] | ((prev: FlowEdge[]) => FlowEdge[])) => void;
    clearCanvas: () => void;
    exportFlow: () => void;
    importFlowJson: (flowJson: string | Record<string, any>) => void;

    recordHistory: () => void;
    undo: () => void;
    redo: () => void;

    addNode: (nodeType: string, position?: FlowPosition | null) => void;
    updateNodeConfig: (nodeId: string, configUpdate: Record<string, any>) => void;
    updateNode: (nodeId: string, updates: Partial<FlowNode>) => void;
    updateNodePosition: (nodeId: string, pos: FlowPosition) => void;
    updateNodePositions: (positionsMap: Record<string, FlowPosition>) => void;
    deleteNode: (nodeId: string) => void;
    duplicateNode: (nodeId: string) => void;
    addEdge: (newEdge: Omit<FlowEdge, 'id'> & { id?: string }) => void;
    deleteEdge: (edgeId: string) => void;

    setVariables: (variables: Record<string, FlowVariableEntry | any>) => void;
    setVariable: (key: string, value: any, type?: string, description?: string) => void;
    deleteVariable: (key: string) => void;
    updateVariable: (oldKey: string, newDef: { key: string; value?: any; type?: string; description?: string }) => void;

    setViewport: (viewport: FlowViewport) => void;
    panBy: (dx: number, dy: number) => void;
    zoomTo: (targetZoom: number, centerPoint?: FlowPosition | null) => void;
    fitToScreen: (containerWidth?: number, containerHeight?: number) => void;
    resetToCenter: (containerWidth?: number, containerHeight?: number) => void;

    setDraggingEdge: (draggingEdge: DraggingEdge | null) => void;

    setSelectedNodeId: (id: string | null) => void;
    toggleLibrary: () => void;
    toggleInspector: () => void;
    toggleTemplates: () => void;
    toggleRunHistory: () => void;
    toggleExecutionPanel: () => void;

    setRunStatus: (runStatus: RunStatus, activeRunId?: string | null) => void;
    updateNodeState: (nodeId: string, stateUpdate: Partial<NodeExecutionState>) => void;
    addExecutionLog: (log: { level?: string; message: string; nodeId?: string | null }) => void;
    clearExecutionLogs: () => void;
    resetExecution: () => void;

    addComment: (params: { x: number; y: number; text?: string; color?: string; author?: string }) => FlowComment | undefined;
    updateComment: (id: string, updates: Partial<FlowComment>) => void;
    deleteComment: (id: string) => void;
    toggleResolveComment: (id: string) => void;
    addCommentReply: (commentId: string, params: { text: string; author?: string }) => void;
    removeDuplicateComments: () => void;
    clearResolvedComments: () => void;

    createGroup: (nodeIds: string[], name?: string) => FlowGroup | undefined;
    dissolveGroup: (groupId: string) => void;
    toggleGroupCollapse: (groupId: string) => void;
    updateGroupName: (groupId: string, name: string) => void;

    getEstimatedCost: () => number;
}

const DEFAULT_VIEWPORT: FlowViewport = { x: 0, y: 0, zoom: 1 };

export const deduplicateComments = (commentList: Partial<FlowComment>[] = []): FlowComment[] => {
    if (!Array.isArray(commentList)) return [];
    const seenIds = new Set<string>();
    const unique: FlowComment[] = [];

    for (const c of commentList) {
        if (!c || (!c.id && c.x === undefined)) continue;
        const normalized: FlowComment = {
            id: c.id || `comm_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
            x: typeof c.x === 'number' ? Math.round(c.x) : 0,
            y: typeof c.y === 'number' ? Math.round(c.y) : 0,
            text: typeof c.text === 'string' ? c.text : '',
            author: c.author || 'You',
            color: c.color || 'neutral',
            status: c.status === 'RESOLVED' ? 'RESOLVED' : 'ACTIVE',
            createdAt: c.createdAt || new Date().toISOString(),
            replies: Array.isArray(c.replies) ? c.replies : []
        };

        if (seenIds.has(normalized.id)) continue;

        // Check if an existing entry has identical location (within 12px) AND identical content
        const isDuplicateLocationAndContent = unique.some(existing => {
            const samePos = Math.abs(existing.x - normalized.x) <= 12 && Math.abs(existing.y - normalized.y) <= 12;
            const sameText = (existing.text || '').trim() === (normalized.text || '').trim();
            return samePos && sameText;
        });

        if (!isDuplicateLocationAndContent) {
            seenIds.add(normalized.id);
            unique.push(normalized);
        }
    }
    return unique;
};

export const useFlowStore = create<FlowStoreState>((set, get) => ({
    // ─── Flow Metadata ───
    flowId: null,
    flowName: 'Untitled Flow',
    flowDescription: '',
    category: 'general',
    currentVersion: 1,
    isDirty: false,
    isSaving: false,

    // ─── Graph Elements ───
    nodes: [],
    edges: [],
    viewport: DEFAULT_VIEWPORT,
    variables: {},
    comments: [],
    groups: [], // { id, name, nodeIds, isCollapsed, color }

    // ─── History for Undo/Redo ───
    past: [],
    future: [],

    // ─── Canvas Interaction State ───
    selectedNodeId: null,
    selectedEdgeId: null,
    draggingEdge: null, // { source, sourceHandle, sourceType, startX, startY, currentX, currentY }
    isLibraryOpen: false,
    isInspectorOpen: false,
    isTemplateDrawerOpen: false,
    isRunHistoryOpen: false,
    isExecutionPanelOpen: false,

    // ─── Execution State ───
    activeRunId: null,
    runStatus: 'IDLE', // IDLE, QUEUED, RUNNING, PAUSED, COMPLETED, FAILED, CANCELLED
    nodeStates: {},    // nodeId -> { status: 'WAITING'|'RUNNING'|'COMPLETED'|'FAILED', progress: number, outputs: {}, error: string }
    executionLogs: [], // Array of { timestamp, level: 'info'|'warn'|'error'|'success', message, nodeId }

    // ─── Set Flow (Full or Partial) ───
    setFlow: (flowUpdate = {}) => {
        set((state) => {
            const next = { ...state };
            if ('id' in flowUpdate && flowUpdate.id !== undefined) next.flowId = flowUpdate.id;
            if ('flowId' in flowUpdate && flowUpdate.flowId !== undefined) next.flowId = flowUpdate.flowId;
            if ('name' in flowUpdate && flowUpdate.name !== undefined) next.flowName = flowUpdate.name;
            if ('flowName' in flowUpdate && flowUpdate.flowName !== undefined) next.flowName = flowUpdate.flowName;
            if ('description' in flowUpdate && flowUpdate.description !== undefined) next.flowDescription = flowUpdate.description;
            if ('category' in flowUpdate && flowUpdate.category !== undefined) next.category = flowUpdate.category;
            if ('current_version' in flowUpdate && flowUpdate.current_version !== undefined) next.currentVersion = flowUpdate.current_version;
            if ('currentVersion' in flowUpdate && flowUpdate.currentVersion !== undefined) next.currentVersion = flowUpdate.currentVersion;
            if ('nodes' in flowUpdate) next.nodes = flowUpdate.nodes || [];
            if ('edges' in flowUpdate) next.edges = flowUpdate.edges || [];
            if ('viewport' in flowUpdate) next.viewport = flowUpdate.viewport || DEFAULT_VIEWPORT;
            if ('variables' in flowUpdate) next.variables = flowUpdate.variables || {};
            
            // Deduplicate incoming comments safely from both root and metadata
            const rawComments = [
                ...(Array.isArray(flowUpdate.comments) ? flowUpdate.comments : []),
                ...(Array.isArray(flowUpdate.metadata?.comments) ? flowUpdate.metadata.comments : [])
            ];
            if (rawComments.length > 0) {
                next.comments = deduplicateComments(rawComments);
            } else if ('comments' in flowUpdate) {
                next.comments = [];
            }

            if ('isDirty' in flowUpdate && flowUpdate.isDirty !== undefined) next.isDirty = flowUpdate.isDirty;
            if ('selectedNodeId' in flowUpdate && flowUpdate.selectedNodeId !== undefined) next.selectedNodeId = flowUpdate.selectedNodeId;
            if ('past' in flowUpdate) next.past = flowUpdate.past || [];
            if ('future' in flowUpdate) next.future = flowUpdate.future || [];
            return next;
        });
    },

    setNodes: (nodesOrUpdater) => {
        set((state) => ({
            nodes: typeof nodesOrUpdater === 'function' ? nodesOrUpdater(state.nodes) : (nodesOrUpdater || []),
            isDirty: true
        }));
    },

    setEdges: (edgesOrUpdater) => {
        set((state) => ({
            edges: typeof edgesOrUpdater === 'function' ? edgesOrUpdater(state.edges) : (edgesOrUpdater || []),
            isDirty: true
        }));
    },

    // ─── Clear Canvas / Remove All Nodes ───
    clearCanvas: () => {
        get().recordHistory();
        set({
            nodes: [],
            edges: [],
            selectedNodeId: null,
            selectedEdgeId: null,
            isDirty: true
        });
        toast.info('Canvas cleared. All nodes removed.');
    },

    // ─── JSON Import & Export ───
    exportFlow: () => {
        const state = get();
        exportFlowToFile(state);
        toast.success('Flow JSON exported successfully');
    },

    importFlowJson: (flowJson) => {
        try {
            const deserialized = deserializeFlow(flowJson);
            get().recordHistory();
            get().setFlow(deserialized);
            toast.success(`Workflow "${deserialized.name}" imported successfully`);
        } catch (err: unknown) {
            const msg = err instanceof Error ? err.message : String(err);
            toast.error(`Import failed: ${msg}`);
        }
    },

    // ─── Undo / Redo Helper ───
    recordHistory: () => {
        const { nodes, edges, past } = get();
        set({
            past: [...past.slice(-20), { nodes: JSON.parse(JSON.stringify(nodes)), edges: JSON.parse(JSON.stringify(edges)) }],
            future: [],
            isDirty: true
        });
    },

    undo: () => {
        const { past, future, nodes, edges } = get();
        if (past.length === 0) return;
        const previous = past[past.length - 1];
        if (!previous) return;
        set({
            nodes: previous.nodes,
            edges: previous.edges,
            past: past.slice(0, -1),
            future: [{ nodes, edges }, ...future],
            isDirty: true
        });
    },

    redo: () => {
        const { past, future, nodes, edges } = get();
        if (future.length === 0) return;
        const next = future[0];
        if (!next) return;
        set({
            nodes: next.nodes,
            edges: next.edges,
            past: [...past, { nodes, edges }],
            future: future.slice(1),
            isDirty: true
        });
    },

    // ─── Node Operations ───
    addNode: (nodeType, position = null) => {
        const def = NODE_REGISTRY[nodeType];
        if (!def) return;

        get().recordHistory();

        const { nodes, viewport } = get();
        const id = `node_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`;
        
        // Calculate centered canvas position if not explicitly supplied
        const pos = position || {
            x: Math.round((-viewport.x + 350) / viewport.zoom),
            y: Math.round((-viewport.y + 200) / viewport.zoom)
        };

        const newNode = {
            id,
            type: nodeType,
            version: 1,
            position: pos,
            config: { ...(def.defaultConfig || {}) },
            inputs: {},
            outputs: {},
            uiState: { collapsed: false, selected: true }
        };

        set({
            nodes: [...nodes, newNode],
            selectedNodeId: id,
            isInspectorOpen: true
        });
    },

    updateNodeConfig: (nodeId, configUpdate) => {
        const { nodes } = get();
        set({
            nodes: nodes.map(n => n.id === nodeId ? { ...n, config: { ...n.config, ...configUpdate } } : n),
            isDirty: true
        });
    },

    updateNode: (nodeId, updates) => {
        const { nodes } = get();
        set({
            nodes: nodes.map(n => n.id === nodeId ? { ...n, ...updates } : n),
            isDirty: true
        });
    },

    updateNodePosition: (nodeId, { x, y }) => {
        const { nodes } = get();
        set({
            nodes: nodes.map(n => n.id === nodeId ? { ...n, position: { x, y } } : n),
            isDirty: true
        });
    },

    updateNodePositions: (positionsMap) => {
        const { nodes } = get();
        set({
            nodes: nodes.map(n => {
                const pos = positionsMap[n.id];
                return pos ? { ...n, position: pos } : n;
            }),
            isDirty: true
        });
    },

    deleteNode: (nodeId) => {
        get().recordHistory();
        const { nodes, edges, selectedNodeId } = get();
        const target = nodes.find(n => n.id === nodeId);
        useSelectionStore.getState().clearSelection();
        set({
            nodes: nodes.filter(n => n.id !== nodeId),
            edges: edges.filter(e => e.source !== nodeId && e.target !== nodeId),
            selectedNodeId: selectedNodeId === nodeId ? null : selectedNodeId,
            isDirty: true
        });
        toast.info(`Deleted node ${target?.label || nodeId}`);
    },

    duplicateNode: (nodeId) => {
        const { nodes } = get();
        const target = nodes.find(n => n.id === nodeId);
        if (!target) return;

        get().recordHistory();
        const newId = `node_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`;
        const duplicatedNode = {
            ...JSON.parse(JSON.stringify(target)),
            id: newId,
            label: target.label ? `${target.label} (Copy)` : undefined,
            position: { x: target.position.x + 40, y: target.position.y + 40 }
        };

        useSelectionStore.getState().selectNode(newId, false);
        set({
            nodes: [...nodes, duplicatedNode],
            selectedNodeId: newId,
            isDirty: true
        });
        toast.success(`Duplicated node ${target.label || target.type}`);
    },

    addEdge: (newEdge) => {
        const { edges } = get();
        // Prevent exact duplicate connections
        const isDuplicate = edges.some(e => 
            e.source === newEdge.source && 
            e.sourceHandle === newEdge.sourceHandle && 
            e.target === newEdge.target && 
            e.targetHandle === newEdge.targetHandle
        );
        if (isDuplicate) return;
        
        get().recordHistory();
        const edgeWithId: FlowEdge = {
            ...newEdge,
            id: `edge_${newEdge.source}_${newEdge.sourceHandle}_${newEdge.target}_${newEdge.targetHandle}_${Date.now()}`
        } as FlowEdge;

        set({
            edges: [...edges, edgeWithId],
            isDirty: true
        });
    },

    deleteEdge: (edgeId) => {
        get().recordHistory();
        const { edges } = get();
        set({
            edges: edges.filter(e => e.id !== edgeId),
            isDirty: true
        });
    },

    // ─── Flow Variables Management ───
    setVariables: (variables) => {
        get().recordHistory();
        set({ variables, isDirty: true });
    },

    setVariable: (key, value, type = 'string', description = '') => {
        if (!key || typeof key !== 'string') return;
        get().recordHistory();
        const { variables } = get();
        set({
            variables: {
                ...variables,
                [key.trim()]: {
                    value,
                    type,
                    description
                }
            },
            isDirty: true
        });
    },

    deleteVariable: (key) => {
        get().recordHistory();
        const { variables } = get();
        const next = { ...variables };
        delete next[key];
        set({ variables: next, isDirty: true });
    },

    updateVariable: (oldKey, newDef) => {
        get().recordHistory();
        const { variables } = get();
        const next = { ...variables };
        if (oldKey !== newDef.key) {
            delete next[oldKey];
        }
        next[newDef.key] = {
            value: newDef.value !== undefined ? newDef.value : '',
            type: newDef.type || 'string',
            description: newDef.description || ''
        };
        set({ variables: next, isDirty: true });
    },

    // ─── Viewport & Pan/Zoom ───
    setViewport: (viewport) => set({ viewport }),

    panBy: (dx, dy) => {
        const { viewport } = get();
        set({
            viewport: {
                ...viewport,
                x: viewport.x + dx,
                y: viewport.y + dy
            }
        });
    },

    zoomTo: (targetZoom, centerPoint = null) => {
        const { viewport } = get();
        const zoom = Math.min(Math.max(targetZoom, 0.2), 2.5);
        if (!centerPoint) {
            set({ viewport: { ...viewport, zoom } });
            return;
        }

        // Zoom relative to mouse cursor coordinates
        const scaleFactor = zoom / viewport.zoom;
        const newX = centerPoint.x - (centerPoint.x - viewport.x) * scaleFactor;
        const newY = centerPoint.y - (centerPoint.y - viewport.y) * scaleFactor;

        set({ viewport: { x: newX, y: newY, zoom } });
    },

    fitToScreen: (containerWidth = (typeof window !== 'undefined' ? window.innerWidth : 1280), containerHeight = (typeof window !== 'undefined' ? window.innerHeight : 800)) => {
        const { nodes } = get();
        if (!nodes || nodes.length === 0) {
            set({ viewport: { x: 0, y: 0, zoom: 1.0 } });
            return;
        }

        // Safe clearance insets to avoid overlapping floating header island (top) and copilot dock (bottom)
        const paddingTop = 90;
        const paddingBottom = 110;
        const paddingLeft = 70;
        const paddingRight = 70;

        let minX = Infinity;
        let minY = Infinity;
        let maxX = -Infinity;
        let maxY = -Infinity;

        nodes.forEach(n => {
            const posX = n.position?.x ?? 0;
            const posY = n.position?.y ?? 0;
            const isComp = n.type === 'output.send_to_project' || n.type === 'composition' || n.type === 'timeline_output';
            const nodeW = 340;
            const nodeH = isComp ? 340 : 260;

            if (posX < minX) minX = posX;
            if (posY < minY) minY = posY;
            if (posX + nodeW > maxX) maxX = posX + nodeW;
            if (posY + nodeH > maxY) maxY = posY + nodeH;
        });

        const graphWidth = maxX - minX;
        const graphHeight = maxY - minY;

        if (graphWidth <= 0 || graphHeight <= 0) {
            set({ viewport: { x: 0, y: 0, zoom: 1.0 } });
            return;
        }

        const safeWidth = Math.max(100, containerWidth - paddingLeft - paddingRight);
        const safeHeight = Math.max(100, containerHeight - paddingTop - paddingBottom);

        const scaleX = safeWidth / graphWidth;
        const scaleY = safeHeight / graphHeight;

        // Cap zoom at 1.0 so small graphs don't become gigantic; clamp within [0.25, 1.0]
        let targetZoom = Math.min(scaleX, scaleY, 1.0);
        targetZoom = Math.max(0.25, Math.min(1.0, targetZoom));
        targetZoom = Number(targetZoom.toFixed(2));

        const targetX = Math.round(paddingLeft + (safeWidth - graphWidth * targetZoom) / 2 - minX * targetZoom);
        const targetY = Math.round(paddingTop + (safeHeight - graphHeight * targetZoom) / 2 - minY * targetZoom);

        set({
            viewport: {
                x: targetX,
                y: targetY,
                zoom: targetZoom
            }
        });
    },

    resetToCenter: (containerWidth = (typeof window !== 'undefined' ? window.innerWidth : 1280), containerHeight = (typeof window !== 'undefined' ? window.innerHeight : 800)) => {
        const { nodes } = get();
        if (!nodes || nodes.length === 0) {
            set({ viewport: { x: 0, y: 0, zoom: 1.0 } });
            return;
        }

        const paddingTop = 90;
        const paddingBottom = 110;
        const paddingLeft = 70;
        const paddingRight = 70;

        let minX = Infinity;
        let minY = Infinity;
        let maxX = -Infinity;
        let maxY = -Infinity;

        nodes.forEach(n => {
            const posX = n.position?.x ?? 0;
            const posY = n.position?.y ?? 0;
            const isComp = n.type === 'output.send_to_project' || n.type === 'composition' || n.type === 'timeline_output';
            const nodeW = 340;
            const nodeH = isComp ? 340 : 260;

            if (posX < minX) minX = posX;
            if (posY < minY) minY = posY;
            if (posX + nodeW > maxX) maxX = posX + nodeW;
            if (posY + nodeH > maxY) maxY = posY + nodeH;
        });

        const graphWidth = maxX - minX;
        const graphHeight = maxY - minY;

        const safeWidth = Math.max(100, containerWidth - paddingLeft - paddingRight);
        const safeHeight = Math.max(100, containerHeight - paddingTop - paddingBottom);

        const targetX = Math.round(paddingLeft + (safeWidth - graphWidth) / 2 - minX);
        const targetY = Math.round(paddingTop + (safeHeight - graphHeight) / 2 - minY);

        set({
            viewport: {
                x: targetX,
                y: targetY,
                zoom: 1.0
            }
        });
    },

    // ─── Dragging Connection Wire ───
    setDraggingEdge: (draggingEdge) => set({ draggingEdge }),

    // ─── Drawer / Panel Toggles (Mutually Exclusive) ───
    setSelectedNodeId: (id) => {
        if (id) {
            closeAllFlowDrawers();
            set({ selectedNodeId: id, isInspectorOpen: true });
        } else {
            set({ selectedNodeId: null, isInspectorOpen: false });
        }
    },
    toggleLibrary: () => toggleFlowDrawer('library'),
    toggleInspector: () => {
        const isOpen = get().isInspectorOpen;
        closeAllFlowDrawers();
        if (!isOpen) set({ isInspectorOpen: true });
    },
    toggleTemplates: () => toggleFlowDrawer('templates'),
    toggleRunHistory: () => toggleFlowDrawer('runHistory'),
    toggleExecutionPanel: () => toggleFlowDrawer('execution'),

    // ─── Execution & Realtime Events ───
    setRunStatus: (runStatus, activeRunId = null) => {
        set({ 
            runStatus, 
            activeRunId: activeRunId !== null ? activeRunId : get().activeRunId,
            isExecutionPanelOpen: runStatus === 'RUNNING' ? true : get().isExecutionPanelOpen
        });
    },

    updateNodeState: (nodeId, stateUpdate) => {
        const { nodeStates } = get();
        const existing = nodeStates[nodeId] || { status: 'IDLE' };
        set({
            nodeStates: {
                ...nodeStates,
                [nodeId]: { ...existing, ...stateUpdate } as NodeExecutionState
            }
        });
    },

    addExecutionLog: (log) => {
        const { executionLogs } = get();
        const newLog = {
            id: `log_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
            timestamp: new Date().toLocaleTimeString(),
            level: log.level || 'info',
            message: log.message,
            nodeId: log.nodeId || null
        };
        set({ executionLogs: [...executionLogs.slice(-100), newLog] });
    },

    clearExecutionLogs: () => set({ executionLogs: [] }),

    resetExecution: () => {
        set({ runStatus: 'IDLE', activeRunId: null, nodeStates: {} });
    },

    // ─── Canvas Comments & Sticky Notes ───
    addComment: ({ x, y, text = '', color = 'neutral', author = 'You' }) => {
        const { comments } = get();
        const roundX = Math.round(x);
        const roundY = Math.round(y);
        
        // Prevent duplicate comment pins dropped at identical location if empty/same text
        const existingNear = comments.find(c => 
            Math.abs(c.x - roundX) <= 16 && 
            Math.abs(c.y - roundY) <= 16 && 
            ((c.text || '').trim() === text.trim() || ((c.text || '').trim() === '' && text.trim() === ''))
        );
        if (existingNear) {
            return existingNear;
        }

        const newComment: FlowComment = {
            id: `comm_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
            x: roundX,
            y: roundY,
            text,
            author,
            color: color || 'neutral',
            status: 'ACTIVE', // 'ACTIVE' | 'RESOLVED'
            createdAt: new Date().toISOString(),
            replies: []
        };
        set(state => ({
            comments: deduplicateComments([...state.comments, newComment]),
            isDirty: true
        }));
        return newComment;
    },

    updateComment: (id, updates) => {
        set(state => ({
            comments: state.comments.map(c => c.id === id ? { ...c, ...updates } : c),
            isDirty: true
        }));
    },

    deleteComment: (id) => {
        set(state => ({
            comments: state.comments.filter(c => c.id !== id),
            isDirty: true
        }));
        toast.info('Comment removed');
    },

    toggleResolveComment: (id) => {
        set(state => ({
            comments: state.comments.map(c => 
                c.id === id 
                    ? { ...c, status: c.status === 'RESOLVED' ? 'ACTIVE' : 'RESOLVED' } 
                    : c
            ),
            isDirty: true
        }));
    },

    addCommentReply: (commentId, { text, author = 'You' }) => {
        if (!text || !text.trim()) return;
        const newReply = {
            id: `rep_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
            text: text.trim(),
            author,
            createdAt: new Date().toISOString()
        };
        set(state => ({
            comments: state.comments.map(c => 
                c.id === commentId 
                    ? { ...c, replies: [...(c.replies || []), newReply] } 
                    : c
            ),
            isDirty: true
        }));
    },

    removeDuplicateComments: () => {
        const { comments } = get();
        const cleaned = deduplicateComments(comments);
        const removedCount = comments.length - cleaned.length;
        if (removedCount > 0) {
            set({ comments: cleaned, isDirty: true });
            toast.success(`Removed ${removedCount} duplicate comment${removedCount > 1 ? 's' : ''}`);
        } else {
            toast.info('No duplicate comments found');
        }
    },

    clearResolvedComments: () => {
        const { comments } = get();
        const active = comments.filter(c => c.status !== 'RESOLVED');
        const count = comments.length - active.length;
        if (count > 0) {
            set({ comments: active, isDirty: true });
            toast.success(`Cleared ${count} resolved comment${count > 1 ? 's' : ''}`);
        } else {
            toast.info('No resolved comments to clear');
        }
    },

    // ─── Node Groups ───
    createGroup: (nodeIds, name = 'Group') => {
        if (!nodeIds || nodeIds.length < 2) return;
        get().recordHistory();
        const COLORS = ['#106876', '#8b5cf6', '#3b82f6', '#10b981', '#f59e0b', '#ef4444'];
        const { groups } = get();
        const newGroup = {
            id: `grp_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
            name,
            nodeIds: [...nodeIds],
            isCollapsed: false,
            color: COLORS[groups.length % COLORS.length]
        };
        set({ groups: [...groups, newGroup], isDirty: true });
        toast.success(`Created group "${name}" with ${nodeIds.length} nodes`);
        return newGroup;
    },

    dissolveGroup: (groupId) => {
        get().recordHistory();
        set(state => ({
            groups: state.groups.filter(g => g.id !== groupId),
            isDirty: true
        }));
        toast.info('Group dissolved');
    },

    toggleGroupCollapse: (groupId) => {
        set(state => ({
            groups: state.groups.map(g =>
                g.id === groupId ? { ...g, isCollapsed: !g.isCollapsed } : g
            ),
            isDirty: true
        }));
    },

    updateGroupName: (groupId, name) => {
        set(state => ({
            groups: state.groups.map(g =>
                g.id === groupId ? { ...g, name } : g
            ),
            isDirty: true
        }));
    },

    // ─── Computed Cost ───
    getEstimatedCost: () => {
        const { nodes } = get();
        let total = 0;
        for (const n of nodes) {
            const def = NODE_REGISTRY[n.type];
            if (def && typeof def.estimatedCredits === 'number') {
                total += def.estimatedCredits;
            }
        }
        return total;
    }
}));

export default useFlowStore;
