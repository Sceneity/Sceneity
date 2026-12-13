import { z } from 'zod';

// Strict socket types supported across Sceneity Creative OS
export const SOCKET_TYPES = [
    'text', 'number', 'boolean', 'json',
    'image', 'image[]',
    'video', 'video[]',
    'audio', 'audio[]',
    'voice', 'character', 'location', 'product',
    'prompt', 'story', 'scene', 'shot', 'storyboard',
    'asset', 'timeline', 'any'
];

export const nodePortSchema = z.object({
    type: z.string().default('any'),
    required: z.boolean().default(false),
    label: z.string().optional(),
    description: z.string().optional()
});

export const flowNodeSchema = z.object({
    id: z.string().min(1),
    type: z.string().min(1),
    version: z.number().int().positive().default(1),
    position: z.object({
        x: z.number(),
        y: z.number()
    }),
    config: z.record(z.string(), z.any()).default({}),
    inputs: z.record(z.string(), z.any()).default({}),
    outputs: z.record(z.string(), z.any()).default({}),
    uiState: z.object({
        collapsed: z.boolean().optional(),
        selected: z.boolean().optional(),
        customLabel: z.string().optional()
    }).optional()
});

export const flowEdgeSchema = z.object({
    id: z.string().min(1),
    source: z.string().min(1),         // source nodeId
    sourceHandle: z.string().min(1),   // output port name
    target: z.string().min(1),         // target nodeId
    targetHandle: z.string().min(1),   // input port name
    sourceType: z.string().optional(),
    targetType: z.string().optional()
});

export const flowViewportSchema = z.object({
    x: z.number().default(0),
    y: z.number().default(0),
    zoom: z.number().min(0.1).max(5).default(1)
});

export const createFlowSchema = z.object({
    name: z.string().min(1).max(255).default('Untitled Flow'),
    description: z.string().max(2000).optional().default(''),
    category: z.string().max(50).default('general'),
    nodes: z.array(flowNodeSchema).default([]),
    edges: z.array(flowEdgeSchema).default([]),
    viewport: flowViewportSchema.default({ x: 0, y: 0, zoom: 1 }),
    variables: z.record(z.string(), z.any()).default({}),
    isPublic: z.boolean().default(false),
    thumbnailUrl: z.string().url().nullable().optional()
});

export const updateFlowSchema = z.object({
    name: z.string().min(1).max(255).optional(),
    description: z.string().max(2000).optional(),
    category: z.string().max(50).optional(),
    nodes: z.array(flowNodeSchema).optional(),
    edges: z.array(flowEdgeSchema).optional(),
    viewport: flowViewportSchema.optional(),
    variables: z.record(z.string(), z.any()).optional(),
    isPublic: z.boolean().optional(),
    thumbnailUrl: z.string().url().nullable().optional(),
    changeSummary: z.string().max(500).optional(),
    createNewVersion: z.boolean().default(false)
});

export const runFlowSchema = z.object({
    flowId: z.string().uuid().optional(),
    variablesOverride: z.record(z.string(), z.any()).default({}),
    targetNodeIds: z.array(z.string()).optional(), // Optional: run only up to target nodes
    forceBypassCache: z.boolean().default(false)
});

export const runSingleNodeSchema = z.object({
    node: flowNodeSchema,
    resolvedInputs: z.record(z.string(), z.any()).default({}),
    variables: z.record(z.string(), z.any()).default({})
});
