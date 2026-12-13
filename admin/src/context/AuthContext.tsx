import React, { createContext, useContext, useState, useEffect, useCallback, type ReactNode } from 'react';

export interface AdminAuthUser {
  id: string;
  email: string;
  name?: string;
  role: string;
  avatar_url?: string | null;
  permissions?: string[];
}

export interface AuthContextValue {
  user: AdminAuthUser | null;
  token: string | null;
  loading: boolean;
  login: (newToken: string, userData: AdminAuthUser) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<AdminAuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [token, setToken] = useState<string | null>(localStorage.getItem('admin_token'));

  const logout = useCallback(() => {
    setToken(null);
    setUser(null);
    localStorage.removeItem('admin_token');
  }, []);

  const fetchUser = useCallback(async () => {
    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:8000/api'}/auth/me`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      const data = await response.json();
      if (response.ok && data?.user?.role === 'admin') {
        setUser(data.user);
      } else {
        logout();
      }
    } catch (error) {
      console.error('Auth error:', error);
      logout();
    } finally {
      setLoading(false);
    }
  }, [token, logout]);

  useEffect(() => {
    if (token) {
      fetchUser();
    } else {
      setLoading(false);
    }
  }, [token, fetchUser]);

  const login = (newToken: string, userData: AdminAuthUser) => {
    if (userData.role !== 'admin') {
      alert('Access denied. Admin privileges required.');
      return;
    }
    setToken(newToken);
    setUser(userData);
    localStorage.setItem('admin_token', newToken);
  };

  return (
    <AuthContext.Provider value={{ user, token, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextValue => {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
};
