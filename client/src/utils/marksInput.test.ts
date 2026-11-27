import { describe, expect, it } from 'vitest';
import { cellText, parseCell, parsePastedColumn } from './marksInput';

describe('parseCell', () => {
  it('reads numbers, absent, not evaluated and empty', () => {
    expect(parseCell('42.5', 50)).toEqual({ ok: true, status: 'present', marks: 42.5 });
    expect(parseCell(' a ', 50)).toEqual({ ok: true, status: 'absent', marks: null });
    expect(parseCell('NE', 50)).toEqual({ ok: true, status: 'not_evaluated', marks: null });
    expect(parseCell('', 50)).toEqual({ ok: true, status: null, marks: null });
  });

  it('rejects marks above the maximum, negatives and junk', () => {
    expect(parseCell('51', 50)).toEqual({ ok: false });
    expect(parseCell('-1', 50)).toEqual({ ok: false });
    expect(parseCell('abc', 50)).toEqual({ ok: false });
    expect(parseCell('1.234', 50)).toEqual({ ok: false });
  });
});

describe('cellText', () => {
  it('round-trips with parseCell', () => {
    expect(cellText({ status: 'absent', marks: null })).toBe('A');
    expect(cellText({ status: 'not_evaluated', marks: null })).toBe('NE');
    expect(cellText({ status: 'present', marks: 7 })).toBe('7');
    expect(cellText({ status: null, marks: null })).toBe('');
  });
});

describe('spreadsheet paste', () => {
  it('takes the first column of each pasted row and ignores the trailing newline', () => {
    expect(parsePastedColumn('12\n18\tignored\nA\n')).toEqual(['12', '18', 'A']);
  });
});
