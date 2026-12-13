import axios from 'axios';
import { API_BASE } from '../utils/api';
import { clearAuthSession, getAuthToken } from './authStorage';

// Create a centralized axios instance
const apiClient = axios.create({
    baseURL: API_BASE,
    timeout: 120000,
    withCredentials: true,
    headers: {
        'Content-Type': 'application/json'
    }
});

apiClient.interceptors.request.use((config) => {
    const token = getAuthToken();
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    const method = String(config.method || 'get').toLowerCase();
    const hasIdempotencyKey = typeof config.headers?.has === 'function'
        ? config.headers.has('Idempotency-Key')
        : Boolean(config.headers?.['Idempotency-Key'] || config.headers?.['idempotency-key']);
    if (['post', 'put', 'patch'].includes(method) && !hasIdempotencyKey) {
        const requestId = globalThis.crypto?.randomUUID?.()
            || [Date.now(), Math.random().toString(36).slice(2)].join('-');
        if (typeof config.headers?.set === 'function') {
            config.headers.set('Idempotency-Key', requestId);
        } else {
            config.headers['Idempotency-Key'] = requestId;
        }
        // Inject clientRequestId into request body for AI generation idempotency
        if (config.data && typeof config.data === 'object' && !config.data.clientRequestId) {
            config.data.clientRequestId = requestId;
        }
    }
    return config;
}, (error) => {
    return Promise.reject(error);
});

// Response Interceptor: Handle global errors
apiClient.interceptors.response.use((response) => {
    const url = response.config?.url || '';
    const charged = Number(response.data?.creditsCharged || 0);
    if (charged > 0 || response.data?.remainingCredits !== undefined) {
        window.dispatchEvent(new CustomEvent('credits:changed', {
            detail: {
                url,
                creditsCharged: charged,
                remainingCredits: response.data?.remainingCredits ?? null
            }
        }));
    }
    return response;
}, (error) => {
    if (error.response?.status === 401) {
        // Only clear session for non-auth endpoints to avoid loops
        const url = error.config?.url || '';
        const isAuthEndpoint = url.includes('/auth/check-email') || 
                               url.includes('/auth/send-otp') || 
                               url.includes('/auth/verify-otp') ||
                               url.includes('/auth/login');
        if (!isAuthEndpoint) {
            clearAuthSession();
        }
    }
    return Promise.reject(error);
});

export default apiClient;
