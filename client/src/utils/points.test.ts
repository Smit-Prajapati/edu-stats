import { describe, expect, it } from 'vitest';
import { sameIds, signedPoints, sortBands, sortRanks } from './points';

describe('points helpers', () => {
  it('shows a sign on every non-zero amount, with a real minus', () => {
    expect(signedPoints(5)).toBe('+5');
    expect(signedPoints(-3)).toBe('−3');
    expect(signedPoints(0)).toBe('0');
  });

  it('compares id lists ignoring order', () => {
    expect(sameIds(['a', 'b'], ['b', 'a'])).toBe(true);
    expect(sameIds(['a'], ['a', 'b'])).toBe(false);
    expect(sameIds([], [])).toBe(true);
  });

  it('orders tiers the way they are read', () => {
    expect(sortBands([{ minPercent: 50 }, { minPercent: 90 }, { minPercent: 70 }]).map((t) => t.minPercent)).toEqual([90, 70, 50]);
    expect(sortRanks([{ rank: 3 }, { rank: 1 }, { rank: 2 }]).map((t) => t.rank)).toEqual([1, 2, 3]);
  });
});
