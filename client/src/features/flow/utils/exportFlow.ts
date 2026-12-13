/**
 * Sceneity Flow Studio — Export Flow Utility (.sceneity-flow.json)
 */
import type { FlowStoreState } from '../state/useFlowStore';

export interface ExportFlowOptions {
    includeVariables?: boolean;
}

export function exportFlowToSceneityFile(
    flowState: Partial<FlowStoreState> & Record<string, any>,
    options: ExportFlowOptions = { includeVariables: true }
): void {
    const payload = {
        sceneityFlowVersion: '2.0',
        exportedAt: new Date().toISOString(),
        name: flowState.flowName || 'Untitled Workflow',
        description: flowState.flowDescription || '',
        category: flowState.category || 'general',
        nodes: flowState.nodes || [],
        edges: flowState.edges || [],
        viewport: flowState.viewport || { x: 0, y: 0, zoom: 1 },
        variables: options.includeVariables ? (flowState.variables || {}) : {},
        metadata: {
            comments: flowState.comments || []
        }
    };

    const jsonStr = JSON.stringify(payload, null, 2);
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');

    const sanitizedName = (flowState.flowName || 'workflow')
        .toLowerCase()
        .replace(/[^a-z0-9_-]/g, '_');

    link.href = url;
    link.download = `${sanitizedName}.sceneity-flow.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
}

export default exportFlowToSceneityFile;
