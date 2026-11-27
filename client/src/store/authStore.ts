import { create } from 'zustand';
import type { AuthUser } from '@/types/auth';

/**
 * - unknown: app just loaded, restoring the session from the refresh cookie
 * - authenticated / unauthenticated: settled
 */
export type AuthStatus = 'unknown' | 'authenticated' | 'unauthenticated';

interface AuthState {
  status: AuthStatus;
  user: AuthUser | null;
  /** Memory only. Never persisted: the refresh cookie is the only durable credential. */
  accessToken: string | null;
  setSession: (user: AuthUser, accessToken: string) => void;
  setToken: (accessToken: string) => void;
  clear: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  status: 'unknown',
  user: null,
  accessToken: null,
  setSession: (user, accessToken) => set({ status: 'authenticated', user, accessToken }),
  setToken: (accessToken) => set({ accessToken }),
  clear: () => set({ status: 'unauthenticated', user: null, accessToken: null }),
}));
