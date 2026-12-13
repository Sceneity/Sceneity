/**
 * ═══════════════════════════════════════════════════════════════════════════════
 * Sceneity Creative OS — Flow JSON Serializer & Normalizer
 * ═══════════════════════════════════════════════════════════════════════════════
 * Converts between the internal React canvas graph representation and the
 * standard provider-independent Flow JSON interchange format.
 */

import { NODE_REGISTRY, type FlowEdge, type FlowNode, type FlowViewport, type NodeDefinition } from '../types/nodeTypes';

export interface SerializedFlow {
    id: string;
    name: string;
    description: string;
    category: string;
    version: number;
    variables: Record<string, any>;
    nodes: Array<{
        id: string;
        type: string;
        data: Record<string, any>;
        position: { x: number; y: number };
    }>;
    edges: Array<{
        id: string;
        source: string;
        target: string;
        sourceHandle: string;
        targetHandle: string;
        sourceType: string;
        targetType: string;
    }>;
    viewport: FlowViewport;
}

export interface DeserializedFlow {
    id: string;
    name: string;
    description: string;
    category: string;
    current_version: number;
    nodes: FlowNode[];
    edges: FlowEdge[];
    variables: Record<string, any>;
    viewport: FlowViewport;
}

/**
 * Serializes internal flow state into standard Flow JSON
 */
export function serializeFlow(flowState: Record<string, any> | null | undefined): SerializedFlow | null {
    if (!flowState) return null;

    const nodes = ((flowState.nodes || []) as FlowNode[]).map((node) => ({
        id: node.id,
        type: node.type,
        data: { ...(node.config || {}), ...(node.data || {}) },
        position: {
            x: Math.round(node.position?.x || 0),
            y: Math.round(node.position?.y || 0)
        }
    }));

    const edges = ((flowState.edges || []) as FlowEdge[]).map((edge) => ({
        id: edge.id || `edge_${edge.source}_${edge.target}`,
        source: edge.source,
        target: edge.target,
        sourceHandle: edge.sourceHandle || 'output',
        targetHandle: edge.targetHandle || 'input',
        sourceType: edge.sourceType || 'any',
        targetType: edge.targetType || 'any'
    }));

    return {
        id: flowState.flowId || flowState.id || `flow_${Date.now()}`,
        name: flowState.flowName || flowState.name || 'Untitled Flow',
        description: flowState.flowDescription || flowState.description || '',
        category: flowState.category || 'general',
        version: flowState.currentVersion || 1,
        variables: flowState.variables || {},
        nodes,
        edges,
        viewport: flowState.viewport || { x: 0, y: 0, zoom: 1 }
    };
}

/**
 * Deserializes standard Flow JSON into internal canvas state
 */
export function deserializeFlow(json: string | Record<string, any>): DeserializedFlow {
    const parsed: Record<string, any> = typeof json === 'string' ? JSON.parse(json) : json;
    if (!parsed || typeof parsed !== 'object') {
        throw new Error('Invalid Flow JSON structure');
    }

    const rawNodes: Record<string, any>[] = Array.isArray(parsed.nodes) ? parsed.nodes : [];
    const rawEdges: Record<string, any>[] = Array.isArray(parsed.edges) ? parsed.edges : [];

    const nodes: FlowNode[] = rawNodes.map((n, idx) => {
        const nodeType: string = n.type || 'text.input';
        const def: Partial<NodeDefinition> = NODE_REGISTRY[nodeType] || {};
        const config = { ...(def.defaultConfig || {}), ...(n.data || {}), ...(n.config || {}) };

        return {
            id: n.id || `node_${Date.now()}_${idx}`,
            type: nodeType,
            version: n.version || 1,
            position: {
                x: Number(n.position?.x) || (idx * 280 + 100),
                y: Number(n.position?.y) || 150
            },
            config,
            inputs: {},
            outputs: {},
            uiState: { collapsed: false, selected: false }
        };
    });

    const edges: FlowEdge[] = rawEdges.map((e, idx) => ({
        id: e.id || `edge_${e.source}_${e.target}_${idx}`,
        source: e.source,
        target: e.target,
        sourceHandle: e.sourceHandle || 'output',
        targetHandle: e.targetHandle || 'input',
        sourceType: e.sourceType || 'any',
        targetType: e.targetType || 'any'
    }));

    return {
        id: parsed.id || `flow_${Date.now()}`,
        name: parsed.name || 'Imported Flow',
        description: parsed.description || '',
        category: parsed.category || 'general',
        current_version: parsed.version || 1,
        nodes,
        edges,
        variables: parsed.variables || {},
        viewport: parsed.viewport || { x: 0, y: 0, zoom: 1 }
    };
}

/**
 * Triggers a browser download of the flow as a formatted .json file
 */
export function exportFlowToFile(flowState: Record<string, any>): void {
    const serialized = serializeFlow(flowState);
    if (!serialized) return;

    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(serialized, null, 2));
    const filename = `${(serialized.name || 'flow').toLowerCase().replace(/\s+/g, '_')}_${Date.now()}.json`;

    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute('download', filename);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
}

/**
 * Reads a JSON file uploaded by the user and parses it as a valid Flow
 */
export function importFlowFromFile(file: File): Promise<DeserializedFlow> {
    return new Promise((resolve, reject) => {
        if (!file) return reject(new Error('No file selected'));

        const reader = new FileReader();
        reader.onload = (event) => {
            try {
                const raw = typeof event.target?.result === 'string' ? event.target.result : '';
                const parsed = JSON.parse(raw);
                const deserialized = deserializeFlow(parsed);
                resolve(deserialized);
            } catch (err: unknown) {
                const msg = err instanceof Error ? err.message : String(err);
                reject(new Error(`Failed to parse Flow JSON: ${msg}`));
            }
        };
        reader.onerror = () => reject(new Error('Failed to read file from disk'));
        reader.readAsText(file);
    });
}
