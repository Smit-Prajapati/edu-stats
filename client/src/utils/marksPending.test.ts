import { describe, expect, it } from 'vitest';
import { displayStatus, isMarksPending } from './marksPending';

const now = new Date('2026-11-19T15:30:00Z');

describe('isMarksPending', () => {
  it('is true for a draft dated before today', () => {
    expect(isMarksPending({ status: 'draft', date: '2026-11-18T00:00:00.000Z' }, now)).toBe(true);
    expect(isMarksPending({ status: 'draft', date: '2026-11-18T23:59:59.000Z' }, now)).toBe(true);
  });

  it('is false for a draft dated today, whatever the time of day, or later', () => {
    expect(isMarksPending({ status: 'draft', date: '2026-11-19T00:00:00.000Z' }, now)).toBe(false);
    expect(isMarksPending({ status: 'draft', date: '2026-12-01T00:00:00.000Z' }, now)).toBe(false);
  });

  it('is never true for a published test, however old', () => {
    expect(isMarksPending({ status: 'published', date: '2020-01-01T00:00:00.000Z' }, now)).toBe(false);
  });
});

describe('displayStatus', () => {
  it('tells draft, marks pending and published apart', () => {
    expect(displayStatus({ status: 'draft', date: '2026-11-25T00:00:00.000Z' }, now)).toBe('draft');
    expect(displayStatus({ status: 'draft', date: '2026-11-01T00:00:00.000Z' }, now)).toBe('pending');
    expect(displayStatus({ status: 'published', date: '2026-11-01T00:00:00.000Z' }, now)).toBe('published');
  });
});
