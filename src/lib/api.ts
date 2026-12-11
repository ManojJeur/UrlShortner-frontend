import axios, { type AxiosError, type InternalAxiosRequestConfig } from 'axios';

const apiOrigin = (import.meta.env.VITE_API_BASE_URL || (import.meta.env.DEV ? 'http://localhost:10000' : 'https://urlshortener-api-3897.onrender.com')).replace(/\/$/, '');
const localBackend = import.meta.env.DEV && /^https?:\/\/localhost:10000$/i.test(apiOrigin);
const baseURL = localBackend ? '' : apiOrigin;
export const api = axios.create({ baseURL: `${baseURL}/api/v1`, headers: { 'Content-Type': 'application/json' }, timeout: 15000 });
export interface ApiEnvelope<T> { success: boolean; message: string; timestamp: string; data: T }
export interface ShortUrl { id: number; originalUrl: string; shortCode: string; shortUrl: string; customAlias: string | null; clickCount: number; enabled: boolean; expiresAt: string | null; createdAt: string }
export interface Page<T> { content: T[]; page: number; size: number; totalElements: number; totalPages: number; hasNext: boolean; hasPrevious: boolean }
export interface AuthData { user: { id?: number; email: string; [key: string]: unknown }; accessToken: string; refreshToken: string; tokenType: string; expiresInSeconds: number }
export interface Point { label: string; count: number }
export interface Metric { name: string; count: number }
export interface Dashboard { totalClicks: number; uniqueShortUrls: number; dailyClicks: Point[]; weeklyClicks: Point[]; monthlyClicks: Point[]; topCountries: Metric[]; topBrowsers: Metric[]; topDevices: Metric[]; topUrls: Metric[]; mostActiveUsers: Metric[] }

const readAuth = () => { try { return JSON.parse(localStorage.getItem('arc-auth') || 'null') as AuthData | null; } catch { return null; } };
export function saveAuth(data: AuthData | null) { if (data) localStorage.setItem('arc-auth', JSON.stringify(data)); else localStorage.removeItem('arc-auth'); window.dispatchEvent(new Event('arc-auth-change')); }
api.interceptors.request.use((config: InternalAxiosRequestConfig) => { const auth = readAuth(); if (auth?.accessToken) config.headers.Authorization = `${auth.tokenType || 'Bearer'} ${auth.accessToken}`; return config; });
let refreshing: Promise<AuthData | null> | null = null;
api.interceptors.response.use((response) => response, async (error: AxiosError) => {
  const original = error.config as (InternalAxiosRequestConfig & { _retried?: boolean }) | undefined;
  const auth = readAuth();
  if (error.response?.status === 401 && original && !original._retried && auth?.refreshToken && !original.url?.includes('/auth/')) {
    original._retried = true;
    refreshing ??= axios.post<ApiEnvelope<AuthData>>(`${baseURL}/api/v1/auth/refresh`, { refreshToken: auth.refreshToken }).then((r) => { saveAuth(r.data.data); return r.data.data; }).catch(() => { saveAuth(null); return null; }).finally(() => { refreshing = null; });
    const updated = await refreshing;
    if (updated) { original.headers.Authorization = `${updated.tokenType || 'Bearer'} ${updated.accessToken}`; return api(original); }
  }
  return Promise.reject(error);
});

export function unwrap<T>(promise: Promise<{ data: ApiEnvelope<T> }>): Promise<T> { return promise.then((r) => r.data.data); }
export function errorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as { message?: string; errors?: Record<string, string> } | undefined;
    if (data?.errors) return Object.values(data.errors).join(' · ');
    if (data?.message) return data.message;
    if (error.code === 'ECONNABORTED') return 'The request took too long. Please try again.';
    if (!error.response) return `Can't reach the API at ${apiOrigin}. Check that your backend is running.`;
  }
  return error instanceof Error ? error.message : 'Something went wrong. Please try again.';
}
export const urlsApi = {
  list: (params: Record<string, string | number | boolean | undefined>, signal?: AbortSignal) => unwrap<Page<ShortUrl>>(api.get('/urls', { params, signal })),
  create: (body: { originalUrl: string; customAlias?: string; expiresAt?: string }) => unwrap<ShortUrl>(api.post('/urls', body)),
  update: (id: number, body: { originalUrl?: string; customAlias?: string | null; expiresAt?: string | null }) => unwrap<ShortUrl>(api.patch(`/urls/${id}`, body)),
  status: (id: number, enabled: boolean) => unwrap<ShortUrl>(api.patch(`/urls/${id}/status`, { enabled })),
  remove: (id: number) => unwrap<void>(api.delete(`/urls/${id}`)),
};
export const authApi = {
  login: (email: string, password: string) => unwrap<AuthData>(api.post('/auth/login', { email, password })),
  register: (email: string, password: string) => unwrap<AuthData>(api.post('/auth/register', { email, password })),
};
export const analyticsApi = { dashboard: (days = 30, limit = 6) => unwrap<Dashboard>(api.get('/analytics/dashboard', { params: { days, limit } })) };
export const aiApi = {
  summary: (days = 30) => unwrap<{ text?: string; summary?: string; content?: string }>(api.get('/ai/traffic/summary', { params: { days } })),
  suggest: (body: { originalUrl: string; brandName?: string; targetKeywords?: string; tone?: string }) => unwrap<{ suggestions?: string[]; requestedAlias?: string; seoFriendlyAlias?: string; rationale?: string }>(api.post('/ai/aliases/suggestions', body)),
};
