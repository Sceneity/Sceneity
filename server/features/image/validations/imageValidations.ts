import { z } from 'zod';

export const designImageSchema = z.object({
    prompt: z.string().min(1, 'Prompt is required').max(2000, 'Prompt is too long'),
    provider: z.string().optional(),
    model: z.string().optional(),
    style: z.string().optional(),
    quality: z.string().optional().default('720p'),
    width: z.number().int().min(256).max(2048).optional(),
    height: z.number().int().min(256).max(2048).optional(),
    negativePrompt: z.string().optional(),
    referenceImage: z.any().optional(), // Can be string or object
    references: z.array(z.any()).optional(),
    character: z.string().optional(),
    element: z.string().optional(),
    colour: z.string().optional(),
    effect: z.string().optional(),
    promptStrength: z.number().min(0).max(100).optional(),
    strength: z.number().min(0).max(1).optional(),
    tune: z.union([z.string(), z.array(z.string())]).optional(),
    seed: z.union([z.number(), z.string()]).optional(),
    batchCount: z.number().int().min(1).max(4).optional(),
});

export const editImageSchema = z.object({
    instruction: z.string().min(1, 'Instruction is required').max(1000),
    image: z.object({
        data: z.string().optional(),
        url: z.string().optional(),
        mimeType: z.string().optional()
    }).refine(data => data.data || data.url, {
        message: "Either image data or url is required",
        path: ["image"]
    }),
    provider: z.string().optional()
});

export const relativeImageSchema = z.object({
    prompt: z.string().min(1, 'Prompt is required').max(2000),
    referenceImageUrl: z.string().url('A valid reference image URL is required'),
    similarityStrength: z.union([z.string(), z.number()]).optional().default(0.7),
    aspectRatio: z.string().optional().default('1:1'),
    style: z.string().optional().default('photorealistic')
});

export const imageEffectSchema = z.object({
    imageUrl: z.string().url('A valid image URL is required'),
    lightDirection: z.string().optional(),
    lightColor: z.string().optional()
});
