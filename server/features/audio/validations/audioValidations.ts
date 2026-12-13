import { z } from 'zod';

export const generateAudioSchema = z.object({
    mode: z.string().optional(),
    prompt: z.string().optional(),
    songType: z.string().optional(),
    genre: z.string().optional(),
    mood: z.string().optional(),
    tempo: z.string().optional(),
    language: z.string().optional(),
    vocalStyle: z.string().optional(),
    durationSeconds: z.number().optional(),
    forceInstrumental: z.boolean().optional(),
    provider: z.string().optional(),
    title: z.string().optional(),
    style: z.string().optional(),
    lyrics: z.string().optional(),
    modelId: z.string().optional(),
    outputFormat: z.string().optional(),
    songStructure: z.string().optional(),
    styleStrength: z.number().optional(),
    weirdness: z.number().optional()
});

export const voiceoverSchema = z.object({
    text: z.string().min(1, 'Text is required').max(5000),
    provider: z.string().optional(),
    voice: z.string().optional(),
    stability: z.number().optional(),
    similarity: z.number().optional(),
    modelId: z.string().optional(),
    voiceStyle: z.number().optional(),
    speakerBoost: z.boolean().optional(),
    outputFormat: z.string().optional(),
    emotion: z.string().optional()
});

export const soundEffectSchema = z.object({
    text: z.string().min(1, 'Prompt is required'),
    durationSeconds: z.number().optional(),
    loop: z.boolean().optional(),
    promptInfluence: z.number().optional(),
    modelId: z.string().optional(),
    category: z.string().optional(),
    outputFormat: z.string().optional()
});
