import { Types } from 'mongoose';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ErrorCode } from '../../common/errors/errorCodes';
import { AuditModel } from '../audit/audit.model';
import { PointTransactionModel } from '../points/points.model';
import { UserModel } from '../users';
import { cancelOwnRedemption, decideRedemption, redeemReward } from './redemption.service';
import { RedemptionModel, RewardModel } from './reward.model';

vi.mock('../me/me.context', () => ({
  studentContext: vi.fn(async (schoolId: string, userId: string) => ({
    schoolId,
    userId,
    name: 'Asha',
    yearId: new Types.ObjectId('64b0000000000000000000a1'),
    classId: new Types.ObjectId('64b0000000000000000000c1'),
    className: '6-A',
  })),
}));

afterEach(() => vi.restoreAllMocks());

const SCHOOL = '64b0000000000000000000b1';
const STUDENT = '64b0000000000000000000d1';
const REWARD = '64b0000000000000000000e1';
const STAFF = '64b0000000000000000000f1';

interface Ledger {
  points: number;
  kind: string;
  redemptionId?: Types.ObjectId;
}

/** A tiny in-memory stand-in for the three collections, so the flow can be followed end to end. */
function world(opts: { balance: number; stock: number | null; cost?: number; requiresApproval?: boolean }) {
  const ledger: Ledger[] = opts.balance > 0 ? [{ points: opts.balance, kind: 'auto' }] : [];
  const reward = {
    _id: new Types.ObjectId(REWARD),
    name: 'Homework pass',
    cost: opts.cost ?? 50,
    stock: opts.stock,
    requiresApproval: opts.requiresApproval ?? false,
    active: true,
  };
  const redemptions: Record<string, unknown>[] = [];

  vi.spyOn(AuditModel, 'create').mockResolvedValue({} as never);
  vi.spyOn(UserModel, 'findById').mockReturnValue({ select: () => Promise.resolve({ name: 'Asha', username: 's.asha.0001' }) } as never);
  vi.spyOn(RewardModel, 'findOne').mockResolvedValue(reward as never);
  vi.spyOn(RewardModel, 'findOneAndUpdate').mockImplementation((async () => {
    if (reward.stock === null || reward.stock <= 0) return null;
    reward.stock -= 1;
    return reward;
  }) as never);
  vi.spyOn(RewardModel, 'updateOne').mockImplementation((async () => {
    if (reward.stock !== null) reward.stock += 1;
    return {};
  }) as never);

  vi.spyOn(PointTransactionModel, 'aggregate').mockImplementation((async () => [{ total: ledger.reduce((s, r) => s + r.points, 0) }]) as never);
  vi.spyOn(PointTransactionModel, 'create').mockImplementation((async (row: Ledger) => {
    ledger.push({ points: row.points, kind: row.kind, redemptionId: row.redemptionId });
    return row;
  }) as never);
  vi.spyOn(PointTransactionModel, 'findOne').mockImplementation((async (f: { redemptionId: Types.ObjectId }) => {
    const spend = ledger.find((r) => r.kind === 'redemption' && String(r.redemptionId) === String(f.redemptionId));
    return spend ? { academicYearId: new Types.ObjectId('64b0000000000000000000a1'), classId: new Types.ObjectId('64b0000000000000000000c1') } : null;
  }) as never);

  vi.spyOn(RedemptionModel, 'create').mockImplementation((async (doc: Record<string, unknown>) => {
    const made = { ...doc, id: String(doc._id), reason: '', createdAt: new Date(), decidedAt: null };
    redemptions.push(made);
    return made;
  }) as never);
  vi.spyOn(RedemptionModel, 'findOne').mockImplementation((async (f: { _id: Types.ObjectId }) =>
    redemptions.find((r) => String(r._id) === String(f._id)) ?? null) as never);
  vi.spyOn(RedemptionModel, 'findOneAndUpdate').mockImplementation((async (f: { _id: Types.ObjectId; status: { $in: string[] } }, patch: Record<string, unknown>) => {
    const row = redemptions.find((r) => String(r._id) === String(f._id));
    if (!row || !f.status.$in.includes(row.status as string)) return null;
    Object.assign(row, patch);
    return row;
  }) as never);
  vi.spyOn(RedemptionModel, 'updateOne').mockImplementation((async () => ({})) as never);

  return { ledger, reward, redemptions, balance: () => ledger.reduce((s, r) => s + r.points, 0) };
}

describe('redeemReward', () => {
  it('spends the points with a negative ledger row and takes one from the stock', async () => {
    const w = world({ balance: 80, stock: 3 });
    const r = await redeemReward(SCHOOL, STUDENT, REWARD);
    expect(r.status).toBe('approved'); // no approval needed: ready to hand over
    expect(w.balance()).toBe(30);
    expect(w.ledger.at(-1)).toMatchObject({ kind: 'redemption', points: -50 });
    expect(w.reward.stock).toBe(2);
  });

  it('keeps the request waiting when the reward needs approval', async () => {
    world({ balance: 80, stock: null, requiresApproval: true });
    const r = await redeemReward(SCHOOL, STUDENT, REWARD);
    expect(r.status).toBe('requested');
  });

  it('refuses when the student cannot afford it, and writes nothing', async () => {
    const w = world({ balance: 20, stock: 3 });
    await expect(redeemReward(SCHOOL, STUDENT, REWARD)).rejects.toMatchObject({ code: ErrorCode.Conflict, message: expect.stringContaining('30 more points') });
    expect(w.ledger).toHaveLength(1);
    expect(w.reward.stock).toBe(3);
  });

  it('refuses when the reward is out of stock', async () => {
    const w = world({ balance: 80, stock: 0 });
    await expect(redeemReward(SCHOOL, STUDENT, REWARD)).rejects.toMatchObject({ code: ErrorCode.Conflict, message: expect.stringContaining('run out') });
    expect(w.balance()).toBe(80);
  });

  it('never lets the balance end below zero when a parallel request spent the points first', async () => {
    const w = world({ balance: 60, stock: null });
    // Both requests pass the first balance check, then both write their spending row.
    const [a, b] = await Promise.allSettled([redeemReward(SCHOOL, STUDENT, REWARD), redeemReward(SCHOOL, STUDENT, REWARD)]);
    expect(w.balance()).toBeGreaterThanOrEqual(0);
    expect([a, b].filter((x) => x.status === 'fulfilled').length).toBeLessThanOrEqual(1);
  });

  it('undoes itself with a refund row (nothing is deleted) if the balance turns negative', async () => {
    const w = world({ balance: 60, stock: 5 });
    // The pre-check sees enough, but another request drained the points before the check after writing.
    const aggregate = PointTransactionModel.aggregate as unknown as ReturnType<typeof vi.fn>;
    aggregate.mockResolvedValueOnce([{ total: 60 }]).mockResolvedValueOnce([{ total: -10 }]);
    await expect(redeemReward(SCHOOL, STUDENT, REWARD)).rejects.toMatchObject({ code: ErrorCode.Conflict });
    expect(w.ledger.map((r) => r.kind)).toEqual(['auto', 'redemption', 'refund']);
    expect(w.ledger[1]!.points + w.ledger[2]!.points).toBe(0);
    expect(w.reward.stock).toBe(5); // the stock it took is given back
  });
});

describe('approval flow', () => {
  async function requested() {
    const w = world({ balance: 80, stock: 2, requiresApproval: true });
    const r = await redeemReward(SCHOOL, STUDENT, REWARD);
    return { w, id: r.id };
  }
  const principal = { userId: STAFF, role: 'principal' };

  it('approve keeps the points spent; handing over then completes it', async () => {
    const { w, id } = await requested();
    expect((await decideRedemption(SCHOOL, principal, id, 'approve', '')).status).toBe('approved');
    expect(w.balance()).toBe(30);
    expect((await decideRedemption(SCHOOL, principal, id, 'fulfil', '')).status).toBe('fulfilled');
    expect(w.balance()).toBe(30);
  });

  it('reject needs a reason, then gives the points back as a NEW row and restores the stock', async () => {
    const { w, id } = await requested();
    await expect(decideRedemption(SCHOOL, principal, id, 'reject', '')).rejects.toMatchObject({ code: ErrorCode.Validation });
    expect(w.balance()).toBe(30);

    const done = await decideRedemption(SCHOOL, principal, id, 'reject', 'Out of the shop');
    expect(done.status).toBe('rejected');
    expect(w.balance()).toBe(80);
    expect(w.ledger.map((r) => r.kind)).toEqual(['auto', 'redemption', 'refund']);
    expect(w.reward.stock).toBe(2);
  });

  it('cannot refund twice: a second reject changes nothing', async () => {
    const { w, id } = await requested();
    await decideRedemption(SCHOOL, principal, id, 'reject', 'No stock left');
    await expect(decideRedemption(SCHOOL, principal, id, 'reject', 'Again')).rejects.toMatchObject({ code: ErrorCode.Conflict });
    expect(w.balance()).toBe(80);
    expect(w.ledger.filter((r) => r.kind === 'refund')).toHaveLength(1);
  });

  it('the student can cancel while it is waiting, but not after approval', async () => {
    const first = await requested();
    expect((await cancelOwnRedemption(SCHOOL, STUDENT, first.id)).status).toBe('cancelled');
    expect(first.w.balance()).toBe(80);

    const second = await requested();
    await decideRedemption(SCHOOL, principal, second.id, 'approve', '');
    await expect(cancelOwnRedemption(SCHOOL, STUDENT, second.id)).rejects.toMatchObject({ code: ErrorCode.Conflict });
  });

  it('a request cannot be handed over before it is approved', async () => {
    const { id } = await requested();
    await expect(decideRedemption(SCHOOL, principal, id, 'fulfil', '')).rejects.toMatchObject({ code: ErrorCode.Conflict });
  });
});
