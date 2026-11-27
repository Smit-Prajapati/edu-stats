import { describe, expect, it } from 'vitest';
import { splitRanked } from './boardLayout';
import { clampCount, previewRows } from './boardPreview';

describe('previewRows', () => {
  it('puts the chosen number of students on each place', () => {
    const rows = previewRows({ first: 5, second: 4, third: 3 });
    expect(rows).toHaveLength(12);
    expect(rows.filter((r) => r.rank === 1)).toHaveLength(5);
    expect(rows.filter((r) => r.rank === 2)).toHaveLength(4);
    expect(rows.filter((r) => r.rank === 3)).toHaveLength(3);
  });

  it('gives everyone on a place the same points, and a lower place fewer', () => {
    const rows = previewRows({ first: 2, second: 2, third: 1 });
    expect(rows.filter((r) => r.rank === 1).map((r) => r.points)).toEqual([100, 100]);
    expect(rows.find((r) => r.rank === 2)!.points).toBeLessThan(100);
  });

  it('feeds the podium layout like real data: three on 1st, two on 2nd, one on 3rd', () => {
    const { podium, rest } = splitRanked(previewRows({ first: 3, second: 2, third: 1 }));
    expect(podium.map((p) => [p.position, p.rows.length])).toEqual([
      ['left', 2],
      ['center', 3],
      ['right', 1],
    ]);
    expect(rest).toEqual([]);
  });

  it('a crowd on 1st ends the podium and the rest go to the list', () => {
    const { podium, rest } = splitRanked(previewRows({ first: 5, second: 5, third: 5 }));
    expect(podium.map((p) => [p.position, p.rows.length])).toEqual([['center', 5]]);
    expect(rest).toHaveLength(10);
  });

  it('can be empty', () => {
    expect(previewRows({ first: 0, second: 0, third: 0 })).toEqual([]);
  });
});

describe('clampCount', () => {
  it('keeps a typed value a whole number from 0 up to the maximum', () => {
    expect(clampCount('5')).toBe(5);
    expect(clampCount('')).toBe(0);
    expect(clampCount('abc')).toBe(0);
    expect(clampCount('-3')).toBe(0);
    expect(clampCount('2.7')).toBe(2);
    expect(clampCount('500')).toBe(12);
  });
});
