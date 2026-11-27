import { describe, expect, it } from 'vitest';
import { dayText, daysUntil, notesText, testTypeText, whenText } from './upcoming';

const now = new Date('2026-11-19T15:00:00Z');

describe('upcoming test dates', () => {
  it('counts whole days, so a test later today is "Today"', () => {
    expect(daysUntil('2026-11-19T00:00:00Z', now)).toBe(0);
    expect(daysUntil('2026-11-20T00:00:00Z', now)).toBe(1);
    expect(daysUntil('2026-11-26T00:00:00Z', now)).toBe(7);
  });

  it('words them for a student', () => {
    expect(whenText('2026-11-19T00:00:00Z', now)).toBe('Today');
    expect(whenText('2026-11-20T00:00:00Z', now)).toBe('Tomorrow');
    expect(whenText('2026-11-24T00:00:00Z', now)).toBe('In 5 days');
  });

  it('uses the plain date when it is far off', () => {
    expect(whenText('2027-02-01T00:00:00Z', now)).not.toMatch(/^In /);
  });
});

describe('dayText', () => {
  it('shows the stored day whatever the time zone, never a day earlier or later', () => {
    expect(dayText('2026-11-18T00:00:00Z', 'en-US')).toBe('Nov 18, 2026');
    expect(dayText('2026-11-18T23:59:00Z', 'en-US')).toBe('Nov 18, 2026');
  });
});

describe('test text', () => {
  it('names the type, using the custom label when there is one', () => {
    expect(testTypeText({ type: 'unit', typeLabel: '' })).toBe('Unit test');
    expect(testTypeText({ type: 'custom', typeLabel: 'Oral test' })).toBe('Oral test');
  });

  it('joins the notes and skips empty ones', () => {
    expect(notesText({ description: 'Chapters 3-4', instructions: 'Bring a calculator' })).toBe('Chapters 3-4 · Bring a calculator');
    expect(notesText({ description: '', instructions: 'Bring a pen' })).toBe('Bring a pen');
    expect(notesText({ description: '', instructions: '' })).toBe('');
  });
});
