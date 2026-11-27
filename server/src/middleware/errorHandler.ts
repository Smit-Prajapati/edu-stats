import type { ErrorRequestHandler, RequestHandler } from 'express';
import { AppError } from '../common/errors/AppError';
import { ErrorCode } from '../common/errors/errorCodes';
import { env } from '../config/env';

export const notFoundHandler: RequestHandler = (_req, _res, next) => {
  next(AppError.notFound('Route not found.'));
};

/** Single place where errors become HTTP responses: `{ error: { code, message, details? } }`. */
export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof AppError) {
    res.status(err.statusCode).json({ error: { code: err.code, message: err.message, details: err.details } });
    return;
  }

  // Malformed JSON bodies from body-parser
  if (typeof err === 'object' && err !== null && (err as { type?: string }).type === 'entity.parse.failed') {
    res.status(400).json({ error: { code: ErrorCode.Validation, message: 'Malformed request body.' } });
    return;
  }

  if (env.NODE_ENV !== 'test') console.error(err);
  // Never leak stack traces or internals to clients.
  res.status(500).json({ error: { code: ErrorCode.Internal, message: 'Something went wrong. Please try again.' } });
};
