/**
 * Sceneity DAG Engine (Directed Acyclic Graph)
 * 
 * Provides:
 * - Graph validation & cycle detection (Kahn's algorithm)
 * - Topological ordering and wave-based parallel tier scheduling
 * - Typed connection compatibility rules
 * - Dynamic variable template interpolation
 */

// Connection compatibility matrix
const COMPATIBILITY_RULES: Record<string, (src: any) => boolean> = {
    any: () => true,
    text: (src: any) => ['text', 'prompt', 'any', 'number', 'boolean'].includes(src),
    prompt: (src: any) => ['text', 'prompt', 'any'].includes(src),
    number: (src: any) => ['number', 'any'].includes(src),
    boolean: (src: any) => ['boolean', 'any'].includes(src),
    json: () => true,
    image: (src: any) => ['image', 'asset', 'any'].includes(src),
    'image[]': (src: any) => ['image', 'image[]', 'asset', 'any'].includes(src),
    video: (src: any) => ['video', 'asset', 'any'].includes(src),
    'video[]': (src: any) => ['video', 'video[]', 'asset', 'any'].includes(src),
    audio: (src: any) => ['audio', 'voice', 'asset', 'any'].includes(src),
    'audio[]': (src: any) => ['audio', 'audio[]', 'voice', 'asset', 'any'].includes(src),
    voice: (src: any) => ['voice', 'audio', 'any'].includes(src),
    character: (src: any) => ['character', 'json', 'any'].includes(src),
    location: (src: any) => ['location', 'json', 'any'].includes(src),
    product: (src: any) => ['product', 'json', 'any'].includes(src),
    story: (src: any) => ['story', 'text', 'json', 'any'].includes(src),
    scene: (src: any) => ['scene', 'json', 'any'].includes(src),
    shot: (src: any) => ['shot', 'json', 'any'].includes(src),
    storyboard: (src: any) => ['storyboard', 'json', 'any'].includes(src),
    asset: (src: any) => ['asset', 'image', 'video', 'audio', 'file', 'model3d', 'any'].includes(src),
    timeline: (src: any) => ['timeline', 'json', 'any'].includes(src),
    condition: (src: any) => ['condition', 'boolean', 'any'].includes(src),
    file: (src: any) => ['file', 'asset', 'any'].includes(src),
    model3d: (src: any) => ['model3d', 'asset', 'any'].includes(src)
};

export function arePortsCompatible(sourceType = 'any', targetType = 'any') {
    if (sourceType === 'any' || targetType === 'any') return true;
    if (sourceType === targetType) return true;
    const rule = COMPATIBILITY_RULES[targetType];
    return rule ? rule(sourceType) : false;
}

/**
 * Validates a DAG and returns topological execution waves.
 * Each wave contains an array of node IDs that can run concurrently in parallel.
 */
export function validateAndSortDAG(nodes: any[] = [], edges: any[] = [], targetNodeIds: any = null) {
    const nodeMap = new Map<string, any>(nodes.map((n: any) => [n.id, n]));
    const adjacency = new Map<string, Set<string>>(); // nodeId -> Set of target nodeIds
    const inDegree = new Map<string, number>();   // nodeId -> number of incoming edges
    const incomingEdges = new Map<string, any[]>(); // nodeId -> Array of incoming edges

    nodes.forEach(n => {
        adjacency.set(n.id, new Set());
        inDegree.set(n.id, 0);
        incomingEdges.set(n.id, []);
    });

    // Validate edges and calculate in-degrees
    for (const edge of edges) {
        if (!nodeMap.has(edge.source)) {
            return { valid: false, error: `Edge references nonexistent source node: ${edge.source}` };
        }
        if (!nodeMap.has(edge.target)) {
            return { valid: false, error: `Edge references nonexistent target node: ${edge.target}` };
        }

        // Validate port compatibility if types are specified
        if (edge.sourceType && edge.targetType) {
            if (!arePortsCompatible(edge.sourceType, edge.targetType)) {
                return {
                    valid: false,
                    error: `Type mismatch: Cannot connect output port type "${edge.sourceType}" on node "${edge.source}" to input port type "${edge.targetType}" on node "${edge.target}"`
                };
            }
        }

        if (!adjacency.get(edge.source)?.has(edge.target)) {
            adjacency.get(edge.source)?.add(edge.target);
            inDegree.set(edge.target, (inDegree.get(edge.target) ?? 0) + 1);
            incomingEdges.get(edge.target)?.push(edge);
        }
    }

    // Filter subgraph if targetNodeIds are specified
    let activeNodeIds = new Set(nodes.map(n => n.id));
    if (targetNodeIds && Array.isArray(targetNodeIds) && targetNodeIds.length > 0) {
        activeNodeIds = getUpstreamDependencies(targetNodeIds, incomingEdges);
    }

    // Kahn's algorithm with wave generation
    const queue: any[] = [];
    nodes.forEach(n => {
        if (activeNodeIds.has(n.id) && inDegree.get(n.id) === 0) {
            queue.push(n.id);
        }
    });

    const executionWaves: any[] = [];
    let visitedCount = 0;
    const currentInDegree = new Map(inDegree);

    let currentWave = [...queue];
    while (currentWave.length > 0) {
        executionWaves.push(currentWave);
        visitedCount += currentWave.length;

        const nextWave: any[] = [];
        for (const nodeId of currentWave) {
            for (const neighborId of (adjacency.get(nodeId) || [])) {
                if (activeNodeIds.has(neighborId)) {
                    currentInDegree.set(neighborId, (currentInDegree.get(neighborId) ?? 0) - 1);
                    if (currentInDegree.get(neighborId) === 0) {
                        nextWave.push(neighborId);
                    }
                }
            }
        }
        currentWave = nextWave;
    }

    if (visitedCount < activeNodeIds.size) {
        return {
            valid: false,
            error: 'Circular dependency cycle detected in workflow DAG. Workflow must be acyclic.'
        };
    }

    return {
        valid: true,
        executionWaves, // Array of arrays: [ [nodeA, nodeB], [nodeC], [nodeD, nodeE] ]
        flatOrder: executionWaves.flat(),
        nodeMap,
        incomingEdges
    };
}

/**
 * Returns all upstream node IDs needed to execute target nodes.
 */
function getUpstreamDependencies(targetNodeIds: any, incomingEdgesMap: any) {
    const upstream = new Set();
    const stack = [...targetNodeIds];

    while (stack.length > 0) {
        const curr = stack.pop();
        if (!upstream.has(curr)) {
            upstream.add(curr);
            const inEdges = incomingEdgesMap.get(curr) || [];
            for (const edge of inEdges) {
                if (!upstream.has(edge.source)) {
                    stack.push(edge.source);
                }
            }
        }
    }
    return upstream;
}

/**
 * Resolves templated variables such as {{variables.varName}}, {varName}, {{nodes.nodeId.outputs.image}}
 * against a variable dictionary, node execution outputs, and runtime context.
 */
export function interpolateVariables(templateString: any, context: Record<string, any> = {}) {
    if (typeof templateString !== 'string') return templateString;

    const runtime = {
        timestamp: Date.now(),
        date: new Date().toLocaleDateString('en-US'),
        time: new Date().toLocaleTimeString('en-US'),
        iso: new Date().toISOString(),
        ...(context.runtime || {})
    };

    const fullContext = {
        ...context,
        runtime,
        variables: context.variables || context
    };

    function resolvePath(pathStr: any) {
        const cleanPath = pathStr.trim();
        const parts = cleanPath.split('.').map((p: any) => p.trim());

        // 1. Direct lookup in fullContext
        let val: any = fullContext;
        let resolved = true;
        for (const p of parts) {
            if (val && typeof val === 'object' && p in val) {
                val = val[p];
            } else {
                resolved = false;
                break;
            }
        }
        if (resolved && val !== undefined) {
            // If variable object format { value: ..., type: ... }
            if (val && typeof val === 'object' && 'value' in val && !Array.isArray(val)) {
                return val.value;
            }
            return val;
        }

        // 2. Lookup in fullContext.variables if not prefixed with 'variables.'
        if (fullContext.variables && typeof fullContext.variables === 'object') {
            let varVal = fullContext.variables;
            let varResolved = true;
            for (const p of parts) {
                if (varVal && typeof varVal === 'object' && p in varVal) {
                    varVal = varVal[p];
                } else {
                    varResolved = false;
                    break;
                }
            }
            if (varResolved && varVal !== undefined) {
                if (varVal && typeof varVal === 'object' && 'value' in varVal && !Array.isArray(varVal)) {
                    return varVal.value;
                }
                return varVal;
            }
        }

        return undefined;
    }

    // Match {{ variableName }} or { variableName }
    return templateString.replace(/\{\{?\s*([\w\.\-]+)\s*\}?\}/g, (match, key) => {
        const resolved = resolvePath(key);
        if (resolved !== undefined && resolved !== null) {
            return typeof resolved === 'object' ? JSON.stringify(resolved) : String(resolved);
        }
        return match; // Leave unreplaced if unknown
    });
}

