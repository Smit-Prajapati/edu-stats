import { describe, expect, it } from 'vitest';
import { affordability, canCancel, percentText, pointsText, redemptionLook, staffActions, stockText } from './rewards';

describe('affordability', () => {
  it('says how far away a reward is', () => {
    expect(affordability(20, 50)).toEqual({ canAfford: false, missing: 30, progress: 40 });
  });
  it('is affordable at exactly the cost and above', () => {
    expect(affordability(50, 50).canAfford).toBe(true);
    expect(affordability(80, 50)).toEqual({ canAfford: true, missing: 0, progress: 100 });
  });
  it('never goes past 100 percent or below 0', () => {
    expect(affordability(0, 50).progress).toBe(0);
    expect(affordability(500, 50).progress).toBe(100);
  });
});

describe('redemption statuses', () => {
  it('only a waiting request can be cancelled by the student', () => {
    expect(canCancel('requested')).toBe(true);
    for (const s of ['approved', 'fulfilled', 'rejected', 'cancelled'] as const) expect(canCancel(s)).toBe(false);
  });

  it('staff can approve or reject a waiting request, and hand over or reject an approved one', () => {
    expect(staffActions('requested')).toEqual(['approve', 'reject']);
    expect(staffActions('approved')).toEqual(['fulfil', 'reject']);
  });

  it('staff have nothing left to do with finished redemptions', () => {
    for (const s of ['fulfilled', 'rejected', 'cancelled'] as const) expect(staffActions(s)).toEqual([]);
  });

  it('describes an approved reward differently when no approval was needed', () => {
    expect(redemptionLook('approved', false).label).toBe('Ready to be handed over');
    expect(redemptionLook('approved', true).label).toBe('Approved: to be handed over');
    expect(redemptionLook('rejected', true).tone).toBe('danger');
  });
});

describe('text helpers', () => {
  it('describes stock', () => {
    expect(stockText(null)).toBe('Unlimited');
    expect(stockText(0)).toBe('Out of stock');
    expect(stockText(3)).toBe('3 left');
  });
  it('pluralises points', () => {
    expect(pointsText(1)).toBe('1 point');
    expect(pointsText(40)).toBe('40 points');
  });
  it('formats percentages', () => {
    expect(percentText(82.5)).toBe('82.5%');
    expect(percentText(80)).toBe('80%');
    expect(percentText(null)).toBe('–');
  });
});
