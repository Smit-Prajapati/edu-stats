import type { CookieOptions, Request, RequestHandler, Response } from 'express';
import { AppError } from '../../common/errors/AppError';
import { env, isProduction } from '../../config/env';
import { registerSchool as registerSchoolService, type RegisterSchoolInput } from '../schools';
import * as authService from './auth.service';
import type { ChangePasswordInput, LoginInput } from './auth.validator';
import type { AuthResult, SessionMeta } from './auth.types';

export const REFRESH_COOKIE = 'refresh_token';

const cookieOptions = (): CookieOptions => ({
  httpOnly: true,
  secure: isProduction || env.COOKIE_SAME_SITE === 'none',
  sameSite: env.COOKIE_SAME_SITE,
  // The cookie is only ever sent to the auth endpoints.
  path: '/api/auth',
});

const meta = (req: Request): SessionMeta => ({
  userAgent: req.get('user-agent') ?? '',
  ip: req.ip ?? '',
});

function respond(res: Response, result: AuthResult) {
  res.cookie(REFRESH_COOKIE, result.refreshToken, {
    ...cookieOptions(),
    maxAge: result.refreshMaxAgeMs,
  });
  res.json({ data: { user: result.user, accessToken: result.accessToken } });
}

export const login: RequestHandler = async (req, res) => {
  const { identifier, password } = req.body as LoginInput;
  respond(res, await authService.login(identifier, password, meta(req)));
};

/** Registers a school + principal. The school stays pending (no sign-in) until a super admin approves it. */
export const registerSchool: RequestHandler = async (req, res) => {
  await registerSchoolService(req.body as RegisterSchoolInput);
  res.status(201).json({ data: { status: 'pending' } });
};

export const refresh: RequestHandler = async (req, res) => {
  try {
    respond(res, await authService.refresh(req.cookies?.[REFRESH_COOKIE], meta(req)));
  } catch (err) {
    if (err instanceof AppError) res.clearCookie(REFRESH_COOKIE, cookieOptions());
    throw err;
  }
};

export const logout: RequestHandler = async (req, res) => {
  await authService.logout(req.cookies?.[REFRESH_COOKIE]);
  res.clearCookie(REFRESH_COOKIE, cookieOptions());
  res.status(204).end();
};

export const changePassword: RequestHandler = async (req, res) => {
  const { currentPassword, newPassword } = req.body as ChangePasswordInput;
  const auth = req.auth!;
  await authService.changePassword(auth.userId, auth.sessionId, currentPassword, newPassword);
  res.status(204).end();
};

export const me: RequestHandler = async (req, res) => {
  res.json({ data: await authService.getCurrentUser(req.auth!.userId) });
};
