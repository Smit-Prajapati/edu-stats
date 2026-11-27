import { Router } from 'express';
import { appConfig } from '../../config/appConfig';

export const healthRouter = Router();

healthRouter.get('/', (_req, res) => {
  res.json({ data: { status: 'ok', app: appConfig.name, time: new Date().toISOString() } });
});
