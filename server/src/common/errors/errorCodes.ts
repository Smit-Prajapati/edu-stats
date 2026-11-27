/** Stable, machine-readable error codes shared with the client (see ai/error-handling.md). */
export const ErrorCode = {
  Validation: 'VALIDATION_ERROR',
  InvalidCredentials: 'AUTH_INVALID_CREDENTIALS',
  /** Access token expired: the client may silently refresh. */
  TokenExpired: 'AUTH_TOKEN_EXPIRED',
  /** Session is unusable (bad token, refresh expired/revoked/reused): the client must log out. */
  SessionExpired: 'AUTH_SESSION_EXPIRED',
  Unauthorized: 'AUTH_UNAUTHORIZED',
  Forbidden: 'FORBIDDEN',
  SchoolSuspended: 'SCHOOL_SUSPENDED',
  SchoolPending: 'SCHOOL_PENDING',
  NotFound: 'NOT_FOUND',
  Conflict: 'CONFLICT',
  RateLimited: 'RATE_LIMITED',
  /** An optional service (e.g. photo storage) has not been configured on the server. */
  NotConfigured: 'NOT_CONFIGURED',
  Internal: 'INTERNAL_ERROR',
} as const;

export type ErrorCodeValue = (typeof ErrorCode)[keyof typeof ErrorCode];
