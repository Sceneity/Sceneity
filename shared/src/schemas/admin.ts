import { z } from 'zod';

export const AdminRoleSchema = z.enum([
  'super_admin',
  'admin',
  'moderator',
  'support',
]);

export type AdminRole = z.infer<typeof AdminRoleSchema>;

export const AdminPermissionSchema = z.enum([
  'users:read',
  'users:write',
  'billing:read',
  'billing:write',
  'models:write',
  'audit:read',
  'projects:manage',
]);

export type AdminPermission = z.infer<typeof AdminPermissionSchema>;

export const ADMIN_ROLE_PERMISSIONS: Record<AdminRole, readonly AdminPermission[]> = {
  super_admin: [
    'users:read',
    'users:write',
    'billing:read',
    'billing:write',
    'models:write',
    'audit:read',
    'projects:manage',
  ],
  admin: [
    'users:read',
    'users:write',
    'billing:read',
    'billing:write',
    'models:write',
    'audit:read',
    'projects:manage',
  ],
  moderator: ['users:read', 'projects:manage', 'audit:read'],
  support: ['users:read', 'billing:read'],
};

export const AdminUserSchema = z.object({
  id: z.string(),
  email: z.string().email(),
  role: AdminRoleSchema,
  permissions: z.array(AdminPermissionSchema),
});

export type AdminUser = z.infer<typeof AdminUserSchema>;

export const AdminLoginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
  totpCode: z.union([z.string().optional(), z.literal('')]),
});

export type AdminLoginInput = z.infer<typeof AdminLoginSchema>;

export const AdminUpdateUserRoleSchema = z.object({
  role: z.enum(['super_admin', 'admin', 'moderator', 'support', 'user']),
  reason: z.string().min(1),
});

export type AdminUpdateUserRoleInput = z.infer<typeof AdminUpdateUserRoleSchema>;

export const AdminAuditLogSchema = z.object({
  id: z.string(),
  admin_user_id: z.string().nullable(),
  action: z.string(),
  target_type: z.string().nullable(),
  target_id: z.string().nullable(),
  metadata: z.record(z.string(), z.unknown()).nullable(),
  created_at: z.string(),
});

export type AdminAuditLog = z.infer<typeof AdminAuditLogSchema>;

export const AdminAuditLogQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().optional(),
  action: z.string().optional(),
  adminUserId: z.string().optional(),
});

export type AdminAuditLogQuery = z.infer<typeof AdminAuditLogQuerySchema>;
