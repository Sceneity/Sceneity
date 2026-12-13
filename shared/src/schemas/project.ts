import { z } from 'zod';

export const ProjectTypeSchema = z.enum([
  'image',
  'video',
  'audio',
  'storyboard',
  'flow',
  'task',
]);

export type ProjectType = z.infer<typeof ProjectTypeSchema>;

export const ProjectSchema = z.object({
  id: z.string(),
  user_id: z.string(),
  name: z.string(),
  type: ProjectTypeSchema.default('image'),
  thumbnail_url: z.string().nullable().optional(),
  created_at: z.string(),
  updated_at: z.string(),
});

export type Project = z.infer<typeof ProjectSchema>;

export const CreateProjectSchema = z.object({
  name: z.string().min(1),
  type: ProjectTypeSchema.default('image'),
  thumbnail_url: z.union([z.string().optional(), z.literal('')]),
});

export type CreateProjectInput = z.infer<typeof CreateProjectSchema>;

export const UpdateProjectSchema = z.object({
  name: z.string().min(1).optional(),
  type: ProjectTypeSchema.optional(),
  thumbnail_url: z.string().nullable().optional(),
});

export type UpdateProjectInput = z.infer<typeof UpdateProjectSchema>;

export const ProjectIdParamsSchema = z.object({
  id: z.string().min(1),
});

export type ProjectIdParams = z.infer<typeof ProjectIdParamsSchema>;

export const ProjectListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().optional(),
  type: ProjectTypeSchema.optional(),
});

export type ProjectListQuery = z.infer<typeof ProjectListQuerySchema>;

export const ProjectListResponseSchema = z.object({
  projects: z.array(ProjectSchema),
  total: z.number(),
  page: z.number(),
  limit: z.number(),
  cached: z.boolean().optional(),
});

export type ProjectListResponse = z.infer<typeof ProjectListResponseSchema>;

export const EnqueueProjectTaskSchema = z.object({
  action: z.enum(['render', 'export', 'thumbnail', 'sync']),
  priority: z.number().int().default(0),
  payload: z.record(z.string(), z.unknown()).optional(),
});

export type EnqueueProjectTaskInput = z.infer<typeof EnqueueProjectTaskSchema>;

export const ProjectTaskJobResponseSchema = z.object({
  jobId: z.string(),
  projectId: z.string(),
  action: z.enum(['render', 'export', 'thumbnail', 'sync']),
  status: z.enum(['queued', 'direct_fallback']),
});

export type ProjectTaskJobResponse = z.infer<typeof ProjectTaskJobResponseSchema>;
