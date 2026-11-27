import type { RequestHandler } from 'express';
import { AppError } from '../common/errors/AppError';
import type { PermissionValue } from '../common/constants/permissions';

/** Requires the authenticated user to hold ALL listed permissions. Always run after `authenticate`. */
export const requirePermission =
  (...required: PermissionValue[]): RequestHandler =>
  (req, _res, next) => {
    const auth = req.auth;
    if (!auth) {
      next(AppError.unauthorized());
      return;
    }
    if (!required.every((p) => auth.permissions.includes(p))) {
      next(AppError.forbidden());
      return;
    }
    next();
  };
