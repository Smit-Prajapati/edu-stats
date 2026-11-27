import { useNotificationStore, type NotificationType } from '@/store/notificationStore';
import { ApiError, ErrorCodes } from '@/services/api/apiError';

/** Identical notifications raised within this window collapse into one. */
export const DEDUPE_WINDOW_MS = 5000;
const AUTO_DISMISS_MS = 6000;

/** Errors the session manager owns: never show them as ordinary error toasts. */
const SESSION_CODES = new Set<string>([
  ErrorCodes.SessionExpired,
  ErrorCodes.TokenExpired,
  ErrorCodes.Unauthorized,
]);

const recent = new Map<string, number>();

function notify(type: NotificationType, message: string, key: string): boolean {
  const now = Date.now();
  const last = recent.get(key);
  if (last !== undefined && now - last < DEDUPE_WINDOW_MS) return false;
  recent.set(key, now);

  const { push, dismiss } = useNotificationStore.getState();
  const id = push({ type, message });
  setTimeout(() => dismiss(id), AUTO_DISMISS_MS);
  return true;
}

/**
 * The single entry point for user-facing notifications.
 * Dedupes by a stable identity, so five failing requests with the same error produce one toast.
 */
export const notificationService = {
  /** Shows an error once per error code. Ignores cancellations and session-managed errors. */
  error(error: ApiError): boolean {
    if (error.isCancelled || error.handledBySession || SESSION_CODES.has(error.code)) return false;
    return notify('error', error.message, error.code);
  },
  /** Generic notification, deduped by type + message. */
  show(type: NotificationType, message: string, key = `${type}:${message}`): boolean {
    return notify(type, message, key);
  },
  /** Test helper. */
  reset() {
    recent.clear();
  },
};
