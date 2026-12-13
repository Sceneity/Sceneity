export const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api';

export interface AdminApiOptions extends Omit<RequestInit, 'body' | 'headers'> {
  token?: string | null;
  data?: unknown;
  body?: BodyInit | null;
  headers?: Record<string, string>;
}

export class AdminApiError extends Error {
  response: { status: number; data: unknown };

  constructor(message: string, status: number, data: unknown) {
    super(message);
    this.name = 'AdminApiError';
    this.response = { status, data };
  }
}

export async function adminApi<T = any>(
  path: string,
  tokenOrOptions: string | null | AdminApiOptions = {},
  legacyOptions: AdminApiOptions = {}
): Promise<T> {
  const usingOptionsObject =
    tokenOrOptions !== null && typeof tokenOrOptions === 'object' && !Array.isArray(tokenOrOptions);
  const options: AdminApiOptions = usingOptionsObject ? tokenOrOptions : legacyOptions;
  const token = usingOptionsObject ? options.token : tokenOrOptions;
  const { token: _token, data, headers: optionHeaders, ...requestOptions } = options;

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(optionHeaders || {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };

  const response = await fetch(`${API_URL}${path}`, {
    method: requestOptions.method || 'GET',
    credentials: 'include',
    ...requestOptions,
    headers,
    body: data !== undefined ? JSON.stringify(data) : requestOptions.body,
  });

  const contentType = response.headers.get('content-type') || '';
  const payload = contentType.includes('application/json') ? await response.json() : await response.text();

  if (!response.ok) {
    const errObj = typeof payload === 'object' && payload !== null ? (payload as Record<string, unknown>) : {};
    const message =
      (typeof errObj.error === 'string' && errObj.error) ||
      (typeof errObj.message === 'string' && errObj.message) ||
      'Admin request failed';
    throw new AdminApiError(message, response.status, payload);
  }

  return payload as T;
}

export const formatNumber = (value: number | string = 0): string =>
  new Intl.NumberFormat('en-IN').format(Number(value || 0));

export const formatCurrency = (value: number | string = 0, currency = 'USD'): string =>
  new Intl.NumberFormat(undefined, {
    style: 'currency',
    currency,
    maximumFractionDigits: 2,
  }).format(Number(value || 0));

export const formatBytes = (value: number | string = 0): string => {
  const bytes = Number(value || 0);
  if (bytes >= 1024 ** 3) return `${(bytes / 1024 ** 3).toFixed(1)} GB`;
  if (bytes >= 1024 ** 2) return `${(bytes / 1024 ** 2).toFixed(1)} MB`;
  if (bytes >= 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${bytes} B`;
};
