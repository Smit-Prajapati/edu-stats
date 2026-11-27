import type { HydratedDocument, Types } from 'mongoose';
import { isDuplicateKeyError } from '../../common/utils/mongo';
import { ResultModel, TestModel } from '../tests/test.model';
import type { TestDoc } from '../tests/test.model';
import { computeResults, type ScoreInput } from '../tests/results.calc';
import { PointSettingsModel, PointTransactionModel, StudentAchievementModel } from './points.model';
import {
  computeAwards,
  DEFAULT_POINT_SETTINGS,
  evaluateAchievements,
  pointSettingsSchema,
  type PointSettings,
  type TestScore,
} from './points.rules';

/** The school's current point rules (the defaults until the principal changes them). */
export async function getPointSettings(schoolId: string): Promise<PointSettings> {
  const doc = await PointSettingsModel.findOne({ schoolId }).lean();
  if (!doc) return DEFAULT_POINT_SETTINGS;
  const parsed = pointSettingsSchema.safeParse({
    participation: doc.participation,
    bands: doc.bands,
    rankBonus: doc.rankBonus,
    improvement: doc.improvement,
  });
  return parsed.success ? parsed.data : DEFAULT_POINT_SETTINGS;
}

type TestRecord = HydratedDocument<TestDoc>;

/** Percentage per student on one test (present students only). */
async function percentages(testId: Types.ObjectId, maxMarks: number) {
  const results = await ResultModel.find({ testId });
  return new Map(
    results
      .filter((r) => r.status === 'present' && r.marks !== null && r.marks !== undefined)
      .map((r) => [String(r.studentUserId), Math.round(((r.marks as number) / maxMarks) * 10000) / 100] as const),
  );
}

/**
 * Brings the points ledger in line with a published test's results, and grants achievements.
 *
 * Idempotent: it compares what the test SHOULD have earned (using the rules snapshotted at publication) with
 * what the ledger already holds for it, and writes only the difference. The first run writes the awards; a
 * later correction writes "correction" rows (positive or negative). Nothing is ever edited or deleted.
 */
export async function syncTestPoints(test: TestRecord): Promise<void> {
  const schoolId = String(test.schoolId);
  const settings = (test.pointsSnapshot as PointSettings | null) ?? (await getPointSettings(schoolId));

  const results = await ResultModel.find({ testId: test._id });
  const scores: TestScore[] = results.map((r) => ({
    studentUserId: String(r.studentUserId),
    status: r.status,
    marks: r.marks ?? null,
  }));

  // The previous published test of the same subject in the same class, for the improvement rule.
  const previousTest = await TestModel.findOne({
    schoolId,
    classId: test.classId,
    subjectId: test.subjectId,
    status: 'published',
    date: { $lt: test.date },
    _id: { $ne: test._id },
  }).sort({ date: -1 });
  const previous = previousTest ? await percentages(previousTest._id, previousTest.maxMarks) : new Map<string, number>();

  const desired = computeAwards(settings, scores, test.maxMarks, previous);
  const desiredByKey = new Map(desired.map((a) => [`${a.studentUserId}|${a.ruleKey}`, a]));

  // What the ledger already holds for this test.
  const held = await PointTransactionModel.aggregate<{ _id: { student: unknown; rule: string }; points: number; rows: number }>([
    { $match: { testId: test._id } },
    { $group: { _id: { student: '$studentUserId', rule: '$ruleKey' }, points: { $sum: '$points' }, rows: { $sum: 1 } } },
  ]);
  const heldByKey = new Map(held.map((h) => [`${String(h._id.student)}|${h._id.rule}`, h]));

  const rows = [];
  for (const key of new Set([...desiredByKey.keys(), ...heldByKey.keys()])) {
    const want = desiredByKey.get(key);
    const have = heldByKey.get(key);
    const delta = (want?.points ?? 0) - (have?.points ?? 0);
    if (delta === 0) continue;
    const [studentUserId, ruleKey] = key.split('|') as [string, string];
    const first = !have;
    rows.push({
      schoolId: test.schoolId,
      academicYearId: test.academicYearId,
      studentUserId,
      classId: test.classId,
      testId: test._id,
      ruleKey,
      kind: first ? 'auto' : 'correction',
      points: delta,
      label: first ? want!.label : `Correction: ${want?.label ?? 'result changed'}`,
    });
  }
  if (rows.length > 0) await PointTransactionModel.insertMany(rows);

  await grantAchievements(test, scores, desired);
}

async function grantAchievements(test: TestRecord, scores: TestScore[], desired: { studentUserId: string; ruleKey: string }[]) {
  const present = scores.filter((s) => s.status === 'present' && s.marks !== null);
  if (present.length === 0) return;
  const studentIds = present.map((s) => s.studentUserId);

  const { rows, stats } = computeResults(
    scores.map((s) => ({ id: s.studentUserId, status: s.status, marks: s.marks }) satisfies ScoreInput),
    test.maxMarks,
  );

  // How many published tests each student scored 90% / 75% or more on (this test included).
  const everything = await ResultModel.find({ schoolId: test.schoolId, studentUserId: { $in: studentIds }, status: 'present' });
  const published = await TestModel.find({ _id: { $in: everything.map((r) => r.testId) }, status: 'published' }).select('maxMarks');
  const maxByTest = new Map(published.map((t) => [String(t._id), t.maxMarks]));
  const counts = new Map<string, { a90: number; a75: number }>();
  for (const r of everything) {
    const max = maxByTest.get(String(r.testId));
    if (!max || r.marks === null || r.marks === undefined) continue;
    const pct = (r.marks / max) * 100;
    const c = counts.get(String(r.studentUserId)) ?? { a90: 0, a75: 0 };
    if (pct >= 90) c.a90++;
    if (pct >= 75) c.a75++;
    counts.set(String(r.studentUserId), c);
  }
  const improved = new Set(desired.filter((d) => d.ruleKey === 'improvement').map((d) => d.studentUserId));

  const docs = present.flatMap((s) => {
    const row = rows.get(s.studentUserId);
    if (!row || row.percentage === null) return [];
    const c = counts.get(s.studentUserId) ?? { a90: 0, a75: 0 };
    return evaluateAchievements({
      percentage: row.percentage,
      rank: row.rank,
      scoredStudents: stats.scored,
      earnedImprovement: improved.has(s.studentUserId),
      testsAtOrAbove90: c.a90,
      testsAtOrAbove75: c.a75,
    }).map((key) => ({ schoolId: test.schoolId, studentUserId: s.studentUserId, key, testId: test._id }));
  });
  if (docs.length === 0) return;
  try {
    // Already-earned achievements hit the unique index and are skipped; the rest are stored.
    await StudentAchievementModel.insertMany(docs, { ordered: false });
  } catch (err) {
    const bulk = err as { writeErrors?: { err?: { code?: number } }[]; code?: number };
    const onlyDuplicates = isDuplicateKeyError(err) || (bulk.writeErrors?.length && bulk.writeErrors.every((w) => w.err?.code === 11000));
    if (!onlyDuplicates) throw err;
  }
}
