import { Router } from 'express';
import type { z } from 'zod';
import { Permission } from '../../common/constants/permissions';
import { authenticate } from '../../middleware/authenticate';
import { requirePermission } from '../../middleware/authorize';
import { requireSchoolId } from '../../middleware/tenant';
import { validateQuery } from '../../middleware/validate';
import { cancelOwnRedemption, listOwnRedemptions, ownRedemptionsQuery, redeemReward } from '../rewards';
import { studentContext } from './me.context';
import * as me from './me.service';

/**
 * A student's own home. One small endpoint per element (cards, leaderboard, achievements, history, results,
 * rewards, redemptions) so each loads, caches and fails on its own. Only accounts holding `me:view` get in (students
 * only); the student is always the signed-in user, and nothing here accepts a student id.
 */
export const meRouter = Router();
meRouter.use(authenticate, requirePermission(Permission.MeView));

const context = (req: Parameters<typeof requireSchoolId>[0] & { auth?: { userId: string } }) =>
  studentContext(requireSchoolId(req), req.auth!.userId);

meRouter.get('/summary', async (req, res) => {
  res.json({ data: await me.summary(await context(req)) });
});

meRouter.get('/leaderboard', async (req, res) => {
  res.json({ data: await me.leaderboard(await context(req)) });
});

meRouter.get('/achievements', async (req, res) => {
  res.json({ data: await me.achievements(await context(req)) });
});

meRouter.get('/points-history', validateQuery(me.pageQuery), async (req, res) => {
  res.json(await me.pointsHistory(await context(req), res.locals.query as z.infer<typeof me.pageQuery>));
});

meRouter.get('/results', validateQuery(me.pageQuery), async (req, res) => {
  res.json(await me.results(await context(req), res.locals.query as z.infer<typeof me.pageQuery>));
});

meRouter.get('/upcoming-tests', validateQuery(me.upcomingQuery), async (req, res) => {
  res.json(await me.upcomingTests(await context(req), res.locals.query as z.infer<typeof me.upcomingQuery>));
});

meRouter.get('/awaiting-results', async (req, res) => {
  res.json({ data: await me.awaitingResults(await context(req)) });
});

meRouter.get('/rewards', async (req, res) => {
  res.json({ data: await me.rewards(await context(req)) });
});

meRouter.get('/redemptions', validateQuery(ownRedemptionsQuery), async (req, res) => {
  res.json(await listOwnRedemptions(await context(req), res.locals.query as z.infer<typeof ownRedemptionsQuery>));
});

meRouter.post('/rewards/:id/redeem', requirePermission(Permission.RewardsRedeem), async (req, res) => {
  res.status(201).json({ data: await redeemReward(requireSchoolId(req), req.auth!.userId, String(req.params.id)) });
});

meRouter.post('/redemptions/:id/cancel', requirePermission(Permission.RewardsRedeem), async (req, res) => {
  res.json({ data: await cancelOwnRedemption(requireSchoolId(req), req.auth!.userId, String(req.params.id)) });
});
