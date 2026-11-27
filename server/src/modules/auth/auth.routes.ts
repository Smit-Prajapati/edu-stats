import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate';
import { loginLimiter, refreshLimiter } from '../../middleware/rateLimiters';
import { validateBody } from '../../middleware/validate';
import { registerSchoolSchema } from '../schools';
import { changePasswordSchema } from './auth.validator';
import * as controller from './auth.controller';
import { loginSchema } from './auth.validator';

export const authRouter = Router();

authRouter.post('/login', loginLimiter, validateBody(loginSchema), controller.login);
authRouter.post('/register-school', loginLimiter, validateBody(registerSchoolSchema), controller.registerSchool);
authRouter.post('/refresh', refreshLimiter, controller.refresh);
authRouter.post('/logout', controller.logout);
authRouter.get('/me', authenticate, controller.me);
authRouter.post('/change-password', authenticate, loginLimiter, validateBody(changePasswordSchema), controller.changePassword);
