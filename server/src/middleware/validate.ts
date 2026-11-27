import type { RequestHandler } from 'express';
import type { ZodType } from 'zod';
import { AppError } from '../common/errors/AppError';

function fail(error: { issues: { path: PropertyKey[]; message: string }[] }) {
  const details = error.issues.map((i) => ({ path: i.path.join('.'), message: i.message }));
  return AppError.validation('Please check the highlighted fields.', details);
}

/** Validates and replaces `req.body` with the parsed (stripped, typed) value. */
export const validateBody =
  <T>(schema: ZodType<T>): RequestHandler =>
  (req, _res, next) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      next(fail(result.error));
      return;
    }
    req.body = result.data;
    next();
  };

/** Validates `req.query`; the parsed value is placed on `res.locals.query` (Express 5 query is read-only). */
export const validateQuery =
  <T>(schema: ZodType<T>): RequestHandler =>
  (req, res, next) => {
    const result = schema.safeParse(req.query);
    if (!result.success) {
      next(fail(result.error));
      return;
    }
    res.locals.query = result.data;
    next();
  };
