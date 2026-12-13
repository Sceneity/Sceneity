import { z } from 'zod';

export const generateVideoSchema = z.object({
    prompt: z.string().min(1, 'Prompt is required').max(4000, 'Prompt is too long'),
    provider: z.string().optional(),
    style: z.string().optional(),
    cameraMotion: z.string().optional(),
    motionStrength: z.number().min(0.1).max(2.0).optional(),
    imageUrl: z.string().optional(),
    startImageUrl: z.string().optional(),
    endImageUrl: z.string().optional(),
    duration: z.number().int().min(1).max(60).optional(),
    width: z.number().int().min(256).max(3840).optional(),
    height: z.number().int().min(256).max(2160).optional(),
    negativePrompt: z.string().max(2000).optional(),
    quality: z.string().optional(),
    includeAudio: z.boolean().optional(),
    aspectRatio: z.string().optional(),
    fps: z.number().int().min(12).max(120).optional(),
    mode: z.enum(['text2video', 'img2video', 'transition']).optional(),
});

export const editVideoSchema = z.object({
    instruction: z.string().min(1, 'Instruction is required').max(2000),
    videoUrl: z.string().url('A valid video URL is required'),
    provider: z.string().optional()
});

export const animateImageSchema = z.object({
    imageUrl: z.string().min(1, 'A valid image URL or base64 is required'),
    endImageUrl: z.string().optional(),
    prompt: z.string().max(3000).optional(),
    cameraMotion: z.string().optional(),
    motionStrength: z.union([z.number(), z.string()]).optional(),
    duration: z.number().int().min(1).max(30).optional(),
    aspectRatio: z.string().optional(),
    quality: z.string().optional(),
    provider: z.string().optional(),
});

export const enhancePromptSchema = z.object({
    prompt: z.string().min(1, 'Prompt is required').max(3000),
    style: z.string().optional(),
    cameraMotion: z.string().optional(),
});

export const videoEffectSchema = z.object({
    videoUrl: z.string().url('A valid video URL is required'),
    effectType: z.string().optional(),
    intensity: z.number().min(0).max(1).optional()
});

