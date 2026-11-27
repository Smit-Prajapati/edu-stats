import axios from 'axios';

/** Codes produced by the server (see server/src/common/errors/errorCodes.ts) plus client-side ones. */
export const ErrorCodes = {
  Network: 'NETWORK_ERROR',
  Timeout: 'TIMEOUT',
  Cancelled: 'CANCELLED',
  Validation: 'VALIDATION_ERROR',
  InvalidCredentials: 'AUTH_INVALID_CREDENTIALS',
  TokenExpired: 'AUTH_TOKEN_EXPIRED',
  SessionExpired: 'AUTH_SESSION_EXPIRED',
  Unauthorized: 'AUTH_UNAUTHORIZED',
  Forbidden: 'FORBIDDEN',
  NotFound: 'NOT_FOUND',
  RateLimited: 'RATE_LIMITED',
  Internal: 'INTERNAL_ERROR',
  Unknown: 'UNKNOWN_ERROR',
} as const;

/** Normalised application error. Every failed request reaches the UI as one of these. */
export class ApiError extends Error {
  /** Set when the session manager already told the user (e.g. session expired). */
  handledBySession = false;

  constructor(
    public readonly code: string,
    message: string,
    public readonly status?: number,
    public readonly details?: unknown,
  ) {
    super(message);
    this.name = 'ApiError';
  }

  get isCancelled() {
    return this.code === ErrorCodes.Cancelled;
  }
}

const FRIENDLY: Record<string, string> = {
  [ErrorCodes.Network]: 'Cannot reach the server. Please check your connection.',
  [ErrorCodes.Timeout]: 'The server took too long to respond. Please try again.',
  [ErrorCodes.Internal]: 'Something went wrong. Please try again.',
  [ErrorCodes.Unknown]: 'Something went wrong. Please try again.',
};

interface ServerErrorBody {
  error?: { code?: string; message?: string; details?: unknown };
}

function codeFromStatus(status: number): string {
  if (status === 401) return ErrorCodes.Unauthorized;
  if (status === 403) return ErrorCodes.Forbidden;
  if (status === 404) return ErrorCodes.NotFound;
  if (status === 429) return ErrorCodes.RateLimited;
  if (status >= 500) return ErrorCodes.Internal;
  return ErrorCodes.Unknown;
}

/** Converts anything thrown by axios/our code into an ApiError. Never exposes raw server internals. */
export function normalizeError(err: unknown): ApiError {
  if (err instanceof ApiError) return err;

  if (axios.isCancel(err)) return new ApiError(ErrorCodes.Cancelled, 'Request cancelled.');

  if (axios.isAxiosError<ServerErrorBody>(err)) {
    if (!err.response) {
      const timedOut = err.code === 'ECONNABORTED' || err.code === 'ETIMEDOUT';
      const code = timedOut ? ErrorCodes.Timeout : ErrorCodes.Network;
      return new ApiError(code, FRIENDLY[code] ?? FRIENDLY[ErrorCodes.Unknown]!);
    }
    const { status, data } = err.response;
    // A gateway/proxy answering for a server that is down is a connectivity problem, not an app bug.
    if (status === 502 || status === 503 || status === 504) {
      return new ApiError(ErrorCodes.Network, FRIENDLY[ErrorCodes.Network]!, status);
    }
    const code = data?.error?.code ?? codeFromStatus(status);
    const message =
      status >= 500
        ? FRIENDLY[ErrorCodes.Internal]!
        : (data?.error?.message ?? FRIENDLY[ErrorCodes.Unknown]!);
    return new ApiError(code, message, status, data?.error?.details);
  }

  return new ApiError(ErrorCodes.Unknown, FRIENDLY[ErrorCodes.Unknown]!);
}
