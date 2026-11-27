import { Types } from 'mongoose';
import { PointTransactionModel, SPENDING_KINDS } from './points.model';

const match = (schoolId: string, yearId: Types.ObjectId | string, studentId: Types.ObjectId | string) => ({
  schoolId: new Types.ObjectId(schoolId),
  academicYearId: new Types.ObjectId(String(yearId)),
  studentUserId: new Types.ObjectId(String(studentId)),
});

const sum = async (filter: Record<string, unknown>): Promise<number> => {
  const [row] = await PointTransactionModel.aggregate<{ total: number }>([
    { $match: filter },
    { $group: { _id: null, total: { $sum: '$points' } } },
  ]);
  return row?.total ?? 0;
};

/** What the student can spend: every row of the ledger this year (earned, corrected, awarded, spent, refunded). */
export const balanceOf = (schoolId: string, yearId: Types.ObjectId | string, studentId: Types.ObjectId | string) =>
  sum(match(schoolId, yearId, studentId));

/** What the student has earned this year: the ledger without spending and refunds. This is what leaderboards rank. */
export const earnedOf = (schoolId: string, yearId: Types.ObjectId | string, studentId: Types.ObjectId | string) =>
  sum({ ...match(schoolId, yearId, studentId), kind: { $nin: [...SPENDING_KINDS] } });
