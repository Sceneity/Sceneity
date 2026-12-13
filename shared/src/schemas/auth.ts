import { z } from 'zod';

export const UserRoleSchema = z.enum(['admin', 'moderator', 'user']);
export type UserRole = z.infer<typeof UserRoleSchema>;

export const AuthUserSchema = z.object({
  id: z.string(),
  email: z.string().email().optional(),
  role: UserRoleSchema.default('user'),
  plan: z.string().default('free'),
  emailVerified: z.boolean().default(false),
});

export type AuthUser = z.infer<typeof AuthUserSchema>;

export const LoginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export type LoginInput = z.infer<typeof LoginSchema>;

export const RegisterSchema = z.object({
  name: z.string().min(1),
  email: z.string().email(),
  password: z.string().min(8),
});

export type RegisterInput = z.infer<typeof RegisterSchema>;
