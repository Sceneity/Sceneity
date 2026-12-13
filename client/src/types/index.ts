export interface StoredUser {
  id: string;
  email: string;
  name?: string;
  role?: string;
  plan?: string;
  credits?: number;
  avatar_url?: string | null;
  email_verified: boolean;
  emailVerified: boolean;
  token?: string;
  accessToken?: string;
  [key: string]: unknown;
}

export interface AuthResponse {
  user?: StoredUser;
  token?: string;
  message?: string;
  error?: string;
  exists?: boolean;
  requiresOtp?: boolean;
  hasPassword?: boolean;
  cooldownSeconds?: number;
}

export interface ApiListResponse<T = unknown> {
  items?: T[];
  total?: number;
  page?: number;
  limit?: number;
  [key: string]: unknown;
}
