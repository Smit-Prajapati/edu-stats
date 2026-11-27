import { Router } from 'express';
import type { z } from 'zod';
import { Permission } from '../../common/constants/permissions';
import { authenticate } from '../../middleware/authenticate';
import { requirePermission } from '../../middleware/authorize';
import { requireSchoolId } from '../../middleware/tenant';
import { validateQuery } from '../../middleware/validate';
import * as board from './board.service';

/**
 * What a smartboard screen reads: one small endpoint per slide so each loads, caches and fails on its own.
 * Only `board:view` (the display account) gets in, and every answer is limited to that board's own classes.
 */
export const boardRouter = Router();
boardRouter.use(authenticate, requirePermission(Permission.BoardView));

boardRouter.get('/config', async (req, res) => {
  res.json({ data: await board.boardConfig(requireSchoolId(req), req.auth!.userId) });
});

boardRouter.get('/leaderboard', validateQuery(board.boardLeaderboardQuery), async (req, res) => {
  const { classId, subjectId } = res.locals.query as z.infer<typeof board.boardLeaderboardQuery>;
  res.json({ data: await board.boardLeaderboard(requireSchoolId(req), req.auth!.userId, classId, subjectId) });
});

boardRouter.get('/subjects', async (req, res) => {
  res.json({ data: await board.boardSubjects(requireSchoolId(req), req.auth!.userId) });
});

boardRouter.get('/improved', async (req, res) => {
  res.json({ data: await board.boardImproved(requireSchoolId(req), req.auth!.userId) });
});

boardRouter.get('/students', async (req, res) => {
  res.json({ data: await board.boardStudents(requireSchoolId(req), req.auth!.userId) });
});

boardRouter.get('/achievements', async (req, res) => {
  res.json({ data: await board.boardAchievements(requireSchoolId(req), req.auth!.userId) });
});
