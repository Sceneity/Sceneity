import type { StoredUser } from '../types';

const USER_STORAGE_KEY = 'user';
const TOKEN_STORAGE_KEY = 'token';

export function getStoredUser(): StoredUser | null {
  const raw = localStorage.getItem(USER_STORAGE_KEY);
  if (!raw) return null;

  try {
    const user = JSON.parse(raw) as Record<string, unknown> | null;
    if (user && typeof user === 'object') {
      const isVerified = Boolean(user.email_verified ?? user.emailVerified ?? true);
      return {
        ...user,
        id: String(user.id ?? ''),
        email: String(user.email ?? ''),
        email_verified: isVerified,
        emailVerified: isVerified,
      };
    }
    return null;
  } catch {
    return null;
  }
}

export function getAuthToken(): string | null {
  const token = localStorage.getItem(TOKEN_STORAGE_KEY);
  if (token && token !== 'undefined' && token !== 'null') return token;

  const user = getStoredUser();
  const userToken = user?.token || user?.accessToken || null;
  return userToken && userToken !== 'undefined' && userToken !== 'null' ? userToken : null;
}

export function storeAuthSession({
  user,
  token,
}: {
  user?: Partial<StoredUser> | null;
  token?: string | null;
}): void {
  if (token && token !== 'undefined' && token !== 'null') {
    localStorage.setItem(TOKEN_STORAGE_KEY, token);
  } else if (user?.token && user.token !== 'undefined' && user.token !== 'null') {
    localStorage.setItem(TOKEN_STORAGE_KEY, user.token);
  }

  if (user) {
    const isVerified = Boolean(user.email_verified ?? user.emailVerified ?? true);
    const normalizedUser = {
      ...user,
      email_verified: isVerified,
      emailVerified: isVerified,
    };
    localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(normalizedUser));
  }
}

export function clearAuthSession(): void {
  localStorage.removeItem(USER_STORAGE_KEY);
  localStorage.removeItem(TOKEN_STORAGE_KEY);
}

export function hasAuthSession(): boolean {
  return Boolean(getAuthToken());
}
