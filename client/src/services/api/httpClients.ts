import axios, { type AxiosInstance } from 'axios';
import { env } from '@/config/env';
import { normalizeError } from './apiError';

function create(): AxiosInstance {
  const client = axios.create({
    baseURL: env.apiUrl,
    withCredentials: true, // sends the HTTP-only refresh cookie to the auth endpoints
    timeout: 20_000,
  });
  return client;
}

/**
 * Bare client for the auth endpoints (login, refresh, logout). It has NO refresh/retry
 * interceptor, which is what excludes the refresh endpoint from refresh-retry logic.
 */
export const authHttp = create();
authHttp.interceptors.response.use(undefined, (err) => Promise.reject(normalizeError(err)));

/** Client for everything else. Auth + refresh interceptors are installed in installAuthInterceptors. */
export const apiClient = create();
