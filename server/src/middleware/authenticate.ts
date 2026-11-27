import type { RequestHandler } from 'express';
import { AppError } from '../common/errors/AppError';
import { verifyAccessToken } from '../modules/auth/token.service';

export const authenticate: RequestHandler = (req, _res, next) => {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) {
    next(AppError.unauthorized());
    return;
  }
  try {
    req.auth = verifyAccessToken(header.slice('Bearer '.length));
    next();
  } catch (err) {
    next(err);
  }
};
