import { z } from 'zod';
import { AppError } from '../../common/errors/AppError';
import { csvQuery } from '../../common/utils/listFilters';
import { isDuplicateKeyError, parseObjectId } from '../../common/utils/mongo';
import { escapeRegex, paginationSchema, skipFor, sortQuery, toMongoSort, type PageMeta } from '../../common/utils/pagination';
import { recordAudit } from '../audit';
import { RewardModel } from './reward.model';

export const rewardSchema = z.object({
  name: z.string().trim().min(2, 'Enter a name for the reward.').max(60),
  description: z.string().trim().max(200).default(''),
  cost: z.number().int('Use whole points.').min(1, 'A reward costs at least 1 point.').max(100000),
  /** null = unlimited. */
  stock: z.number().int('Use a whole number.').min(0).max(100000).nullable().default(null),
  requiresApproval: z.boolean().default(false),
});
export type RewardInput = z.infer<typeof rewardSchema>;

export const REWARD_STATUSES = ['active', 'inactive'] as const;

export const rewardListQuery = paginationSchema.extend({
  /** Comma-separated: "active", "inactive" or both. Missing = every reward. */
  status: csvQuery(z.enum(REWARD_STATUSES)),
  ...sortQuery(['name', 'cost', 'stock', 'createdAt'] as const).shape,
});

interface RewardRow {
  id: string;
  name: string;
  description: string;
  cost: number;
  stock: number | null;
  requiresApproval: boolean;
  active: boolean;
}

const toDto = (r: RewardRow) => ({
  id: r.id,
  name: r.name,
  description: r.description,
  cost: r.cost,
  stock: r.stock,
  requiresApproval: r.requiresApproval,
  active: r.active,
});

export async function listRewards(schoolId: string, { page, pageSize, search, status, sort, order }: z.infer<typeof rewardListQuery>) {
  const filter: Record<string, unknown> = { schoolId };
  if (status?.length === 1) filter.active = status[0] === 'active';
  if (search) filter.name = { $regex: escapeRegex(search), $options: 'i' };

  const [rows, total] = await Promise.all([
    RewardModel.find(filter)
      .sort(toMongoSort(sort, order, 'name'))
      .collation({ locale: 'en', numericOrdering: true })
      .skip(skipFor(page, pageSize))
      .limit(pageSize),
    RewardModel.countDocuments(filter),
  ]);
  const meta: PageMeta = { page, pageSize, total };
  return { data: rows.map((r) => toDto(r as unknown as RewardRow)), meta };
}

export async function createReward(schoolId: string, actorId: string, input: RewardInput) {
  let reward;
  try {
    reward = await RewardModel.create({ schoolId, ...input });
  } catch (err) {
    if (isDuplicateKeyError(err)) throw AppError.conflict('A reward with this name already exists.');
    throw err;
  }
  await recordAudit({
    schoolId,
    actorId,
    action: 'rewards.created',
    targetType: 'reward',
    targetId: reward._id,
    summary: `Added the reward "${reward.name}" for ${reward.cost} points`,
    details: input,
  });
  return toDto(reward as unknown as RewardRow);
}

async function loadReward(schoolId: string, id: string) {
  const reward = await RewardModel.findOne({ _id: parseObjectId(id, 'Reward'), schoolId });
  if (!reward) throw AppError.notFound('Reward not found.');
  return reward;
}

/** Changes apply to new redemptions only: earlier ones keep the name and cost they were made with. */
export async function updateReward(schoolId: string, actorId: string, id: string, input: RewardInput) {
  const reward = await loadReward(schoolId, id);
  const before = { name: reward.name, cost: reward.cost, stock: reward.stock, requiresApproval: reward.requiresApproval };
  reward.set(input);
  try {
    await reward.save();
  } catch (err) {
    if (isDuplicateKeyError(err)) throw AppError.conflict('A reward with this name already exists.');
    throw err;
  }
  await recordAudit({
    schoolId,
    actorId,
    action: 'rewards.updated',
    targetType: 'reward',
    targetId: reward._id,
    summary: `Edited the reward "${reward.name}"`,
    details: { before, after: input },
  });
  return toDto(reward as unknown as RewardRow);
}

export async function setRewardActive(schoolId: string, actorId: string, id: string, active: boolean) {
  const reward = await loadReward(schoolId, id);
  if (reward.active === active) throw AppError.conflict(active ? 'This reward is already on.' : 'This reward is already switched off.');
  reward.active = active;
  await reward.save();
  await recordAudit({
    schoolId,
    actorId,
    action: active ? 'rewards.reactivated' : 'rewards.deactivated',
    targetType: 'reward',
    targetId: reward._id,
    summary: `${active ? 'Switched on' : 'Switched off'} the reward "${reward.name}"`,
  });
  return toDto(reward as unknown as RewardRow);
}
