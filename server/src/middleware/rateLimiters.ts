import rateLimit from 'express-rate-limit';
import { ErrorCode } from '../common/errors/errorCodes';
import { env } from '../config/env';

const limited = { error: { code: ErrorCode.RateLimited, message: 'Too many attempts. Please try again later.' } };
const skip = () => env.NODE_ENV === 'test';

/** Credential endpoints: strict, per IP. */
export const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: limited,
  skip,
});

/** Refresh is called silently by the client; allow more headroom. */
export const refreshLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 60,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: limited,
  skip,
});

/** Signing a photo upload talks to nothing external but each signature is an upload slot: keep it modest, per IP. */
export const photoSignatureLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  limit: 60,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: limited,
  skip,
});
