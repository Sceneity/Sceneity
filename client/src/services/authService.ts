import apiClient from './apiClient';
import { API_BASE } from '../utils/api';
import { clearAuthSession, getStoredUser, hasAuthSession, storeAuthSession } from './authStorage';
import type { AuthResponse, StoredUser } from '../types';

export const authService = {
  checkEmail: async (email: string): Promise<AuthResponse> => {
    const response = await apiClient.post<AuthResponse>('/auth/check-email', { email });
    return response.data;
  },

  sendOTP: async (
    email: string,
    password?: string,
    type?: string,
    name?: string
  ): Promise<AuthResponse> => {
    const response = await apiClient.post<AuthResponse>('/auth/send-otp', {
      email,
      password,
      type,
      name,
    });
    return response.data;
  },

  verifyOTP: async (
    email: string,
    otp: string,
    password?: string,
    name?: string
  ): Promise<AuthResponse> => {
    const response = await apiClient.post<AuthResponse>('/auth/verify-otp', {
      email,
      otp,
      password,
      name,
    });
    if (response.data.user) {
      storeAuthSession({ user: response.data.user, token: response.data.token });
    }
    return response.data;
  },

  login: async (email: string, password: string): Promise<AuthResponse> => {
    const response = await apiClient.post<AuthResponse>('/auth/login', { email, password });
    if (response.data.user) {
      storeAuthSession({ user: response.data.user, token: response.data.token });
    }
    return response.data;
  },

  googleLogin: (returnTo = '/chat'): void => {
    const safeReturnTo =
      returnTo && returnTo.startsWith('/') && !returnTo.startsWith('//') && returnTo !== '/'
        ? returnTo
        : '/chat';
    window.location.href = `${API_BASE}/auth/google?returnTo=${encodeURIComponent(safeReturnTo)}`;
  },

  fetchCurrentUser: async (): Promise<StoredUser | null> => {
    try {
      const response = await apiClient.get<AuthResponse>('/auth/me');
      if (response.data.user) {
        storeAuthSession({ user: response.data.user, token: response.data.token });
        return response.data.user;
      }
    } catch (e) {
      console.error('Failed to fetch current user:', e);
    }
    return null;
  },

  logout: async (): Promise<void> => {
    try {
      await apiClient.post('/auth/logout');
    } catch (e) {
      console.error('Logout error', e);
    }
    clearAuthSession();
    window.location.href = '/auth';
  },

  getCurrentUser: (): StoredUser | null => {
    return getStoredUser();
  },

  isAuthenticated: (): boolean => {
    return hasAuthSession();
  },

  updateProfile: async (name: string): Promise<AuthResponse> => {
    const response = await apiClient.put<AuthResponse>('/auth/profile', { name });
    if (response.data.user) {
      storeAuthSession({ user: response.data.user, token: response.data.token });
    }
    return response.data;
  },
};

export default authService;
