import { Router } from 'express';
import type { z } from 'zod';
import { Permission } from '../../common/constants/permissions';
import { authenticate } from '../../middleware/authenticate';
import { requirePermission } from '../../middleware/authorize';
import { requireSchoolId } from '../../middleware/tenant';
import { validateBody, validateQuery } from '../../middleware/validate';
import * as service from './points.service';

export const pointsRouter = Router();
pointsRouter.use(authenticate);

const caller = (req: { auth?: { userId: string; role: string } }) => ({ userId: req.auth!.userId, role: req.auth!.role });

pointsRouter.get('/settings', requirePermission(Permission.PointsView), async (req, res) => {
  res.json({ data: await service.getSettings(requireSchoolId(req)) });
});

pointsRouter.put('/settings', requirePermission(Permission.PointsManage), validateBody(service.pointSettingsSchema), async (req, res) => {
  res.json({ data: await service.saveSettings(requireSchoolId(req), req.auth!.userId, req.body) });
});

pointsRouter.get('/leaderboard', requirePermission(Permission.PointsView), validateQuery(service.leaderboardQuery), async (req, res) => {
  res.json(await service.leaderboard(requireSchoolId(req), caller(req), res.locals.query as z.infer<typeof service.leaderboardQuery>));
});

pointsRouter.get('/students', requirePermission(Permission.PointsAward), async (req, res) => {
  res.json({ data: await service.awardableStudents(requireSchoolId(req), caller(req)) });
});

pointsRouter.post('/award', requirePermission(Permission.PointsAward), validateBody(service.awardSchema), async (req, res) => {
  res.status(201).json({ data: await service.awardManually(requireSchoolId(req), caller(req), req.body as service.AwardInput) });
});

pointsRouter.get('/students/:id', requirePermission(Permission.PointsView), async (req, res) => {
  res.json({ data: await service.studentHistory(requireSchoolId(req), caller(req), String(req.params.id)) });
});

pointsRouter.get('/achievements', requirePermission(Permission.PointsView), async (req, res) => {
  res.json({ data: await service.achievementCatalogue(requireSchoolId(req)) });
});
