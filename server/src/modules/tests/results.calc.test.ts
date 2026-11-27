import { describe, expect, it } from 'vitest';
import { computeResults, type ScoreInput } from './results.calc';

const present = (id: string, marks: number): ScoreInput => ({ id, status: 'present', marks });

describe('computeResults', () => {
  it('ranks by marks with competition ranking for ties (1, 2, 2, 4)', () => {
    const { rows } = computeResults([present('a', 90), present('b', 80), present('c', 80), present('d', 70)], 100);
    expect([rows.get('a')!.rank, rows.get('b')!.rank, rows.get('c')!.rank, rows.get('d')!.rank]).toEqual([1, 2, 2, 4]);
  });

  it('computes percentage, average, highest and lowest from scored students only', () => {
    const { rows, stats } = computeResults(
      [present('a', 40), present('b', 20), { id: 'c', status: 'absent', marks: null }, { id: 'd', status: 'not_evaluated', marks: null }, { id: 'e', status: null, marks: null }],
      50,
    );
    expect(rows.get('a')).toEqual({ percentage: 80, rank: 1 });
    expect(stats).toMatchObject({ scored: 2, absent: 1, notEvaluated: 1, pending: 1, average: 30, averagePercentage: 60, highest: 40, lowest: 20 });
  });

  it('never ranks absent, not-evaluated or pending students', () => {
    const { rows } = computeResults([present('a', 10), { id: 'b', status: 'absent', marks: null }, { id: 'c', status: null, marks: null }], 10);
    expect(rows.get('b')).toEqual({ percentage: null, rank: null });
    expect(rows.get('c')).toEqual({ percentage: null, rank: null });
  });

  it('buckets the score distribution by percentage', () => {
    const { stats } = computeResults([present('a', 10), present('b', 45), present('c', 65), present('d', 80), present('e', 100)], 100);
    expect(stats.distribution.map((d) => d.count)).toEqual([1, 1, 1, 2]);
  });

  it('handles an empty test', () => {
    const { stats } = computeResults([], 100);
    expect(stats).toMatchObject({ scored: 0, average: null, highest: null, lowest: null });
  });
});
