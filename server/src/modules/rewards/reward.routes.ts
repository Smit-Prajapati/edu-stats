import { Router } from 'express';
import type { z } from 'zod';
import { Permission } from '../../common/constants/permissions';
import { authenticate } from '../../middleware/authenticate';
import { requirePermission } from '../../middleware/authorize';
import { requireSchoolId } from '../../middleware/tenant';
import { validateBody, validateQuery } from '../../middleware/validate';
import * as redemptions from './redemption.service';
import * as rewards from './reward.service';

/** Managing the rewards a school offers (principal / school admin). */
export const rewardRouter = Router();
rewardRouter.use(authenticate, requirePermission(Permission.RewardsManage));

rewardRouter.get('/', validateQuery(rewards.rewardListQuery), async (req, res) => {
  res.json(await rewards.listRewards(requireSchoolId(req), res.locals.query as z.infer<typeof rewards.rewardListQuery>));
});

rewardRouter.post('/', validateBody(rewards.rewardSchema), async (req, res) => {
  res.status(201).json({ data: await rewards.createReward(requireSchoolId(req), req.auth!.userId, req.body as rewards.RewardInput) });
});

rewardRouter.patch('/:id', validateBody(rewards.rewardSchema), async (req, res) => {
  res.json({ data: await rewards.updateReward(requireSchoolId(req), req.auth!.userId, String(req.params.id), req.body as rewards.RewardInput) });
});

rewardRouter.post('/:id/deactivate', async (req, res) => {
  res.json({ data: await rewards.setRewardActive(requireSchoolId(req), req.auth!.userId, String(req.params.id), false) });
});

rewardRouter.post('/:id/reactivate', async (req, res) => {
  res.json({ data: await rewards.setRewardActive(requireSchoolId(req), req.auth!.userId, String(req.params.id), true) });
});

/** The redemption queue: approve, reject and hand over (teachers only for their own classes' students). */
export const redemptionRouter = Router();
redemptionRouter.use(authenticate, requirePermission(Permission.RewardsApprove));

const caller = (req: { auth?: { userId: string; role: string } }) => ({ userId: req.auth!.userId, role: req.auth!.role });

redemptionRouter.get('/', validateQuery(redemptions.redemptionListQuery), async (req, res) => {
  res.json(await redemptions.listRedemptions(requireSchoolId(req), caller(req), res.locals.query as z.infer<typeof redemptions.redemptionListQuery>));
});

for (const action of ['approve', 'reject', 'fulfil'] as const) {
  redemptionRouter.post(`/:id/${action}`, validateBody(redemptions.decisionSchema), async (req, res) => {
    const { reason } = req.body as { reason: string };
    res.json({ data: await redemptions.decideRedemption(requireSchoolId(req), caller(req), String(req.params.id), action, reason) });
  });
}
