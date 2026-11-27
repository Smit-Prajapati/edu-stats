import type { AxiosError, AxiosInstance, InternalAxiosRequestConfig } from 'axios';
import { refreshAccessToken } from '@/services/auth/refreshAccessToken';
import { sessionManager } from '@/services/session/sessionManager';
import { useAuthStore } from '@/store/authStore';
import { ApiError, ErrorCodes, normalizeError } from '../apiError';

type RetriableConfig = InternalAxiosRequestConfig & { _retried?: boolean };

/** A refresh failure that means "the session is gone" (server said no), as opposed to "no network". */
const isSessionRejection = (err: ApiError) => err.status === 401 || err.status === 403;

/**
 * - Attaches the in-memory access token.
 * - On AUTH_TOKEN_EXPIRED: refreshes once (shared across concurrent requests) and retries the request once.
 * - On any other 401, or a rejected refresh: ends the session. Never loops.
 */
export function installAuthInterceptors(client: AxiosInstance) {
  client.interceptors.request.use((config) => {
    const token = useAuthStore.getState().accessToken;
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
  });

  client.interceptors.response.use(undefined, async (error: AxiosError) => {
    const apiError = normalizeError(error);
    const config = error.config as RetriableConfig | undefined;
    if (apiError.status !== 401 || !config) throw apiError;

    if (apiError.code === ErrorCodes.TokenExpired && !config._retried) {
      config._retried = true;
      try {
        const token = await refreshAccessToken();
        config.headers.Authorization = `Bearer ${token}`;
        return await client.request(config);
      } catch (retryErr) {
        const failure = normalizeError(retryErr);
        // Retry failed for a non-auth reason (network, 500...): surface it, keep the session.
        if (!isSessionRejection(failure)) throw failure;
        failure.handledBySession = true;
        sessionManager.end('expired');
        throw failure;
      }
    }

    apiError.handledBySession = true;
    sessionManager.end('expired');
    throw apiError;
  });
}
