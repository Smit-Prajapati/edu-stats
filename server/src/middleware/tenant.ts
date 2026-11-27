import type { Request } from 'express';
import { AppError } from '../common/errors/AppError';

/**
 * Tenant isolation entry point. The schoolId ALWAYS comes from the verified token,
 * never from the request body, query or params. Services take it as an explicit argument
 * and every school-owned query must include it.
 */
export function requireSchoolId(req: Request): string {
  const schoolId = req.auth?.schoolId;
  if (!schoolId) throw AppError.forbidden('This action requires a school account.');
  return schoolId;
}
