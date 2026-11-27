import { describe, expect, it } from 'vitest';
import { canAfford, firstStatus, shortBy, TRANSITIONS } from './redemption.rules';

describe('redemption rules', () => {
  it('a reward without approval is ready to hand over; one with approval waits', () => {
    expect(firstStatus(false)).toBe('approved');
    expect(firstStatus(true)).toBe('requested');
  });

  it('only the steps that take a request back refund the points', () => {
    expect(TRANSITIONS.reject.refunds).toBe(true);
    expect(TRANSITIONS.cancel.refunds).toBe(true);
    expect(TRANSITIONS.approve.refunds).toBe(false);
    expect(TRANSITIONS.fulfil.refunds).toBe(false);
  });

  it('students can only cancel before approval; handing over needs approval first', () => {
    expect(TRANSITIONS.cancel.from).toEqual(['requested']);
    expect(TRANSITIONS.fulfil.from).toEqual(['approved']);
    expect(TRANSITIONS.approve.from).toEqual(['requested']);
  });

  it('never lets a finished redemption move again', () => {
    for (const rule of Object.values(TRANSITIONS)) {
      for (const done of ['fulfilled', 'rejected', 'cancelled'] as const) expect(rule.from).not.toContain(done);
    }
  });

  it('counts affordability and the shortfall', () => {
    expect(canAfford(50, 50)).toBe(true);
    expect(canAfford(49, 50)).toBe(false);
    expect(shortBy(20, 50)).toBe(30);
    expect(shortBy(80, 50)).toBe(0);
  });
});
