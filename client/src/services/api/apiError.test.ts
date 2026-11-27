import axios, { AxiosError, CanceledError } from 'axios';
import { describe, expect, it } from 'vitest';
import { ApiError, ErrorCodes, normalizeError } from './apiError';

const responseError = (status: number, data: unknown) =>
  new AxiosError('failed', 'ERR_BAD_RESPONSE', undefined, undefined, {
    status,
    data,
    statusText: '',
    headers: {},
    config: { headers: new axios.AxiosHeaders() },
  });

describe('normalizeError', () => {
  it('maps a missing response to a network error', () => {
    const err = normalizeError(new AxiosError('Network Error', 'ERR_NETWORK'));
    expect(err.code).toBe(ErrorCodes.Network);
  });

  it('treats gateway errors (API down behind a proxy) as a network problem', () => {
    for (const status of [502, 503, 504]) {
      expect(normalizeError(responseError(status, '')).code).toBe(ErrorCodes.Network);
    }
  });

  it('maps timeouts', () => {
    expect(normalizeError(new AxiosError('timeout', 'ECONNABORTED')).code).toBe(ErrorCodes.Timeout);
  });

  it('flags cancellation so it is never shown to users', () => {
    expect(normalizeError(new CanceledError()).isCancelled).toBe(true);
  });

  it('uses the server error code and message', () => {
    const err = normalizeError(
      responseError(401, { error: { code: 'AUTH_TOKEN_EXPIRED', message: 'Access token expired.' } }),
    );
    expect(err).toMatchObject({ code: 'AUTH_TOKEN_EXPIRED', status: 401 });
  });

  it('hides server internals for 5xx responses', () => {
    const err = normalizeError(responseError(500, { error: { code: 'INTERNAL_ERROR', message: 'stack trace here' } }));
    expect(err.message).not.toContain('stack');
  });

  it('passes ApiError through unchanged', () => {
    const original = new ApiError('X', 'x');
    expect(normalizeError(original)).toBe(original);
  });
});
