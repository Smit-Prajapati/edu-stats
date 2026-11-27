import { describe, expect, it } from 'vitest';
import { computeAwards, DEFAULT_POINT_SETTINGS, evaluateAchievements, pointSettingsSchema, type TestScore } from './points.rules';

const present = (id: string, marks: number): TestScore => ({ studentUserId: id, status: 'present', marks });
const total = (awards: { studentUserId: string; points: number }[], id: string) =>
  awards.filter((a) => a.studentUserId === id).reduce((sum, a) => sum + a.points, 0);

describe('computeAwards', () => {
  const scores = [present('a', 46), present('b', 41), present('c', 41), present('d', 28), { studentUserId: 'e', status: 'absent', marks: null } as TestScore];

  it('gives participation, the best score band and a rank bonus (ties share the rank)', () => {
    const awards = computeAwards(DEFAULT_POINT_SETTINGS, scores, 50, new Map());
    expect(total(awards, 'a')).toBe(5 + 20 + 15); // took it + 92% + rank 1
    expect(total(awards, 'b')).toBe(5 + 15 + 10); // 82% + rank 2
    expect(total(awards, 'c')).toBe(5 + 15 + 10); // tied with b: same rank, same bonus
    expect(total(awards, 'd')).toBe(5 + 5); // 56%: no rank bonus (rank 4)
  });

  it('never rewards or penalises absent or not-evaluated students', () => {
    const awards = computeAwards(DEFAULT_POINT_SETTINGS, scores, 50, new Map());
    expect(awards.some((a) => a.studentUserId === 'e')).toBe(false);
  });

  it('adds improvement points only when the gain reaches the threshold', () => {
    const previous = new Map([['a', 80], ['b', 60], ['d', 55]]); // a: +12, b: +22, d: +1
    const awards = computeAwards(DEFAULT_POINT_SETTINGS, scores, 50, previous);
    const improved = awards.filter((a) => a.ruleKey === 'improvement').map((a) => a.studentUserId).sort();
    expect(improved).toEqual(['a', 'b']);
  });

  it('skips the rank bonus when fewer than three students were ranked', () => {
    const awards = computeAwards(DEFAULT_POINT_SETTINGS, [present('a', 40), present('b', 30)], 50, new Map());
    expect(awards.some((a) => a.ruleKey === 'rank')).toBe(false);
  });

  it('respects disabled rules and zero-point tiers', () => {
    const awards = computeAwards(
      { ...DEFAULT_POINT_SETTINGS, participation: { enabled: false, points: 5 }, bands: { enabled: false, tiers: [] }, rankBonus: { enabled: false, tiers: [] }, improvement: { enabled: false, minGain: 10, points: 10 } },
      scores,
      50,
      new Map(),
    );
    expect(awards).toEqual([]);
  });
});

describe('evaluateAchievements', () => {
  const base = { percentage: 70, rank: 5, scoredStudents: 20, earnedImprovement: false, testsAtOrAbove90: 0, testsAtOrAbove75: 0 };

  it('always includes first steps', () => {
    expect(evaluateAchievements(base)).toEqual(['first_result']);
  });

  it('awards perfect score, top of the class, rising star and the streak badges', () => {
    const keys = evaluateAchievements({ ...base, percentage: 100, rank: 1, earnedImprovement: true, testsAtOrAbove90: 3, testsAtOrAbove75: 5 });
    expect(keys).toEqual(['first_result', 'perfect_score', 'top_of_class', 'rising_star', 'high_flyer', 'steady_scorer']);
  });

  it('does not make a tiny class winner "top of the class"', () => {
    expect(evaluateAchievements({ ...base, rank: 1, scoredStudents: 2 })).not.toContain('top_of_class');
  });
});

describe('pointSettingsSchema', () => {
  it('accepts the defaults and rejects duplicate tiers or negative points', () => {
    expect(pointSettingsSchema.safeParse(DEFAULT_POINT_SETTINGS).success).toBe(true);
    expect(pointSettingsSchema.safeParse({ ...DEFAULT_POINT_SETTINGS, bands: { enabled: true, tiers: [{ minPercent: 50, points: 5 }, { minPercent: 50, points: 9 }] } }).success).toBe(false);
    expect(pointSettingsSchema.safeParse({ ...DEFAULT_POINT_SETTINGS, participation: { enabled: true, points: -1 } }).success).toBe(false);
  });
});
