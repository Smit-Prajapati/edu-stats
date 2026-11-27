import { AxiosError, type AxiosAdapter, type InternalAxiosRequestConfig } from 'axios';
import { beforeEach, describe, expect, it } from 'vitest';
import { apiClient } from '@/services/api/apiClient';
import { authHttp } from '@/services/api/httpClients';
import { notificationService } from '@/services/notifications/notificationService';
import { sessionManager } from '@/services/session/sessionManager';
import { useAuthStore } from '@/store/authStore';
import { useNotificationStore } from '@/store/notificationStore';
import type { AuthUser } from '@/types/auth';

const user: AuthUser = { id: '1', name: 'T', email: 't@example.com', username: null, role: 'teacher', schoolId: 's', permissions: [] };

const ok = (config: InternalAxiosRequestConfig, data: unknown) =>
  Promise.resolve({ data, status: 200, statusText: 'OK', headers: {}, config });

const fail = (config: InternalAxiosRequestConfig, status: number, code: string) =>
  Promise.reject(
    new AxiosError('failed', 'ERR_BAD_REQUEST', config, undefined, {
      data: { error: { code, message: code } },
      status,
      statusText: '',
      headers: {},
      config,
    }),
  );

let refreshCalls = 0;
let apiCalls = 0;

function install(refreshResult: 'ok' | 'rejected') {
  refreshCalls = 0;
  apiCalls = 0;
  const api: AxiosAdapter = async (config) => {
    apiCalls++;
    await new Promise((r) => setTimeout(r, 5));
    const header = config.headers.get('Authorization');
    return header === 'Bearer fresh' ? ok(config, { data: 'secret' }) : fail(config, 401, 'AUTH_TOKEN_EXPIRED');
  };
  const auth: AxiosAdapter = async (config) => {
    refreshCalls++;
    await new Promise((r) => setTimeout(r, 20));
    return refreshResult === 'ok'
      ? ok(config, { data: { user, accessToken: 'fresh' } })
      : fail(config, 401, 'AUTH_SESSION_EXPIRED');
  };
  apiClient.defaults.adapter = api;
  authHttp.defaults.adapter = auth;
}

beforeEach(() => {
  notificationService.reset();
  useNotificationStore.setState({ items: [] });
  sessionManager.start(user, 'stale');
});

describe('auth interceptors', () => {
  it('shares ONE refresh across concurrent expired requests and retries each once', async () => {
    install('ok');
    const results = await Promise.all([1, 2, 3, 4, 5].map(() => apiClient.get('/students')));

    expect(refreshCalls).toBe(1);
    expect(results.every((r) => r.status === 200)).toBe(true);
    expect(apiCalls).toBe(10); // 5 initial + 5 retries, no retry loops
    expect(useAuthStore.getState().accessToken).toBe('fresh');
  });

  it('ends the session once, without retrying, when the refresh is rejected', async () => {
    install('rejected');
    const settled = await Promise.allSettled([1, 2, 3].map(() => apiClient.get('/students')));

    expect(settled.every((s) => s.status === 'rejected')).toBe(true);
    expect(refreshCalls).toBe(1);
    expect(useAuthStore.getState()).toMatchObject({ status: 'unauthenticated', accessToken: null, user: null });
    const toasts = useNotificationStore.getState().items;
    expect(toasts).toHaveLength(1);
    expect(toasts[0]?.message).toMatch(/session has expired/i);
  });

  it('does not try to refresh when the refresh endpoint itself returns 401', async () => {
    install('rejected');
    await expect(authHttp.post('/auth/refresh')).rejects.toMatchObject({ code: 'AUTH_SESSION_EXPIRED' });
    expect(refreshCalls).toBe(1);
  });
});
