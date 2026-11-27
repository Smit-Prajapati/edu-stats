import { authHttp } from '@/services/api/httpClients';
import type { AuthPayload } from '@/types/auth';

interface Envelope<T> {
  data: T;
}

/**
 * Pure HTTP functions: no toasts, no store writes. Callers decide what to do with results.
 * Uses the bare auth client so these calls never trigger refresh-and-retry.
 */
export const authApi = {
  async login(identifier: string, password: string, signal?: AbortSignal): Promise<AuthPayload> {
    const res = await authHttp.post<Envelope<AuthPayload>>('/auth/login', { identifier, password }, { signal });
    return res.data.data;
  },

  async refresh(signal?: AbortSignal): Promise<AuthPayload> {
    const res = await authHttp.post<Envelope<AuthPayload>>('/auth/refresh', undefined, { signal });
    return res.data.data;
  },

  async logout(signal?: AbortSignal): Promise<void> {
    await authHttp.post('/auth/logout', undefined, { signal });
  },
};
