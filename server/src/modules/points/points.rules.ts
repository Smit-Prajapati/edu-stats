import { z } from 'zod';
import { computeResults, type EntryStatus } from '../tests/results.calc';

// ── Settings (what a school can configure) ──────────────────────────────────

const points = z.number().int().min(0).max(1000);

export const pointSettingsSchema = z.object({
  /** Points for taking a test. */
  participation: z.object({ enabled: z.boolean(), points }),
  /** Points for the highest tier whose minimum percentage the score reaches. */
  bands: z.object({
    enabled: z.boolean(),
    tiers: z
      .array(z.object({ minPercent: z.number().min(0).max(100), points }))
      .max(8)
      .refine((t) => new Set(t.map((x) => x.minPercent)).size === t.length, { message: 'Each percentage can only be used once.' }),
  }),
  /** Bonus for finishing at a rank in the class. */
  rankBonus: z.object({
    enabled: z.boolean(),
    tiers: z
      .array(z.object({ rank: z.number().int().min(1).max(10), points }))
      .max(8)
      .refine((t) => new Set(t.map((x) => x.rank)).size === t.length, { message: 'Each rank can only be used once.' }),
  }),
  /** Points when a score beats the previous published test of the same subject by at least `minGain` percentage points. */
  improvement: z.object({ enabled: z.boolean(), minGain: z.number().min(1).max(100), points }),
});
export type PointSettings = z.infer<typeof pointSettingsSchema>;

export const DEFAULT_POINT_SETTINGS: PointSettings = {
  participation: { enabled: true, points: 5 },
  bands: {
    enabled: true,
    tiers: [
      { minPercent: 90, points: 20 },
      { minPercent: 75, points: 15 },
      { minPercent: 60, points: 10 },
      { minPercent: 40, points: 5 },
    ],
  },
  rankBonus: {
    enabled: true,
    tiers: [
      { rank: 1, points: 15 },
      { rank: 2, points: 10 },
      { rank: 3, points: 5 },
    ],
  },
  improvement: { enabled: true, minGain: 10, points: 10 },
};

// ── Awards for one test ─────────────────────────────────────────────────────

export type RuleKey = 'participation' | 'band' | 'rank' | 'improvement';

export interface Award {
  studentUserId: string;
  ruleKey: RuleKey;
  points: number;
  label: string;
}

export interface TestScore {
  studentUserId: string;
  status: EntryStatus | null;
  marks: number | null;
}

/** A rank bonus only means something when enough students were ranked. */
export const MIN_RANKED_FOR_RANK_BONUS = 3;

/**
 * The points every student earns for one published test under the given settings. Pure: no database.
 * Absent and not-evaluated students earn nothing and are never penalised.
 * `previous` maps a student to their percentage on the previous published test of the same subject.
 */
export function computeAwards(
  settings: PointSettings,
  scores: TestScore[],
  maxMarks: number,
  previous: ReadonlyMap<string, number>,
): Award[] {
  const { rows, stats } = computeResults(
    scores.map((s) => ({ id: s.studentUserId, status: s.status, marks: s.marks })),
    maxMarks,
  );
  const awards: Award[] = [];
  const add = (a: Award) => a.points > 0 && awards.push(a);

  for (const s of scores) {
    const row = rows.get(s.studentUserId);
    if (s.status !== 'present' || s.marks === null || !row || row.percentage === null) continue;
    const percentage = row.percentage;

    if (settings.participation.enabled) {
      add({ studentUserId: s.studentUserId, ruleKey: 'participation', points: settings.participation.points, label: 'Took the test' });
    }

    if (settings.bands.enabled) {
      const tier = [...settings.bands.tiers].sort((a, b) => b.minPercent - a.minPercent).find((t) => percentage >= t.minPercent);
      if (tier) add({ studentUserId: s.studentUserId, ruleKey: 'band', points: tier.points, label: `Scored ${tier.minPercent}% or more` });
    }

    if (settings.rankBonus.enabled && row.rank !== null && stats.scored >= MIN_RANKED_FOR_RANK_BONUS) {
      const tier = settings.rankBonus.tiers.find((t) => t.rank === row.rank);
      if (tier) add({ studentUserId: s.studentUserId, ruleKey: 'rank', points: tier.points, label: `Rank ${row.rank} in the class` });
    }

    const before = previous.get(s.studentUserId);
    if (settings.improvement.enabled && before !== undefined) {
      const gain = Math.round((percentage - before) * 100) / 100;
      if (gain >= settings.improvement.minGain) {
        add({ studentUserId: s.studentUserId, ruleKey: 'improvement', points: settings.improvement.points, label: `Improved by ${gain} points` });
      }
    }
  }
  return awards;
}

// ── Achievements ────────────────────────────────────────────────────────────

export const ACHIEVEMENTS = [
  { key: 'first_result', title: 'First steps', description: 'Took a first published test.' },
  { key: 'perfect_score', title: 'Perfect score', description: 'Scored 100% on a test.' },
  { key: 'top_of_class', title: 'Top of the class', description: 'Finished first in the class on a test.' },
  { key: 'high_flyer', title: 'High flyer', description: 'Scored 90% or more on three tests.' },
  { key: 'rising_star', title: 'Rising star', description: 'Improved clearly on a previous test in the same subject.' },
  { key: 'steady_scorer', title: 'Steady scorer', description: 'Scored 75% or more on five tests.' },
] as const;
export type AchievementKey = (typeof ACHIEVEMENTS)[number]['key'];

export interface AchievementFacts {
  /** Percentage on the test being evaluated. */
  percentage: number;
  rank: number | null;
  scoredStudents: number;
  earnedImprovement: boolean;
  /** Across all this student's published tests, including this one. */
  testsAtOrAbove90: number;
  testsAtOrAbove75: number;
}

/** Which achievements the facts qualify for (the caller stores only the ones not earned yet). */
export function evaluateAchievements(f: AchievementFacts): AchievementKey[] {
  const keys: AchievementKey[] = ['first_result'];
  if (f.percentage >= 100) keys.push('perfect_score');
  if (f.rank === 1 && f.scoredStudents >= MIN_RANKED_FOR_RANK_BONUS) keys.push('top_of_class');
  if (f.earnedImprovement) keys.push('rising_star');
  if (f.testsAtOrAbove90 >= 3) keys.push('high_flyer');
  if (f.testsAtOrAbove75 >= 5) keys.push('steady_scorer');
  return keys;
}
