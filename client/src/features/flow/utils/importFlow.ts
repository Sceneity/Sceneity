/**
 * Sceneity Flow Studio — Import Flow Utility (.sceneity-flow.json)
 */
export async function importFlowFromSceneityFile(file: File | null | undefined) {
    if (!file) throw new Error('No file provided');

    const text = await file.text();
    let data: Record<string, any>;
    try {
        data = JSON.parse(text);
    } catch (err) {
        throw new Error('Invalid JSON file. Please provide a valid .sceneity-flow.json file.');
    }

    if (!Array.isArray(data.nodes)) {
        throw new Error('Malformed workflow file: missing "nodes" array.');
    }

    return {
        name: data.name || file.name.replace(/\.sceneity-flow\.json$/i, '').replace(/\.json$/i, ''),
        description: data.description || '',
        category: data.category || 'general',
        nodes: data.nodes || [],
        edges: Array.isArray(data.edges) ? data.edges : [],
        viewport: data.viewport || { x: 0, y: 0, zoom: 1 },
        variables: data.variables || {},
        comments: data.metadata?.comments || []
    };
}

export default importFlowFromSceneityFile;
