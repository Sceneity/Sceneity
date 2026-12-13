import { z } from 'zod';

export const GenerationTypeSchema = z.enum([
  'image',
  'video',
  'audio',
  'music',
  'speech',
  'chat',
  '3d',
]);
export type GenerationType = z.infer<typeof GenerationTypeSchema>;

export const GenerationStatusSchema = z.enum([
  'queued',
  'processing',
  'completed',
  'failed',
  'cancelled',
]);
export type GenerationStatus = z.infer<typeof GenerationStatusSchema>;

export const GenerationProgressEventSchema = z.object({
  jobId: z.string(),
  generationId: z.string().optional(),
  type: GenerationTypeSchema,
  status: GenerationStatusSchema,
  progress: z.number().min(0).max(100).optional(),
  message: z.string().optional(),
  outputUrl: z.string().optional(),
  error: z.string().optional(),
});
export type GenerationProgressEvent = z.infer<typeof GenerationProgressEventSchema>;
