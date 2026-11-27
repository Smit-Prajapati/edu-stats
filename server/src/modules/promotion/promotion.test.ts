import { describe, expect, it } from 'vitest';
import { suggestClassName, suggestNextYear, suggestYearName } from './promotion.names';
import { planPromotion, type ClassMapping } from './promotion.plan';

const classes = [
  { id: 'c8a', name: 'Grade 8-A', classTeacherId: 't1' },
  { id: 'c8b', name: 'Grade 8-B', classTeacherId: 't2' },
  { id: 'c10', name: 'Grade 10', classTeacherId: 't3' },
];
const students = [
  { studentId: 's1', classId: 'c8a' },
  { studentId: 's2', classId: 'c8a' },
  { studentId: 's3', classId: 'c8b' },
  { studentId: 's4', classId: 'c10' },
  { studentId: 's5', classId: 'c10' },
];
const mappings: ClassMapping[] = [
  { fromClassId: 'c8a', toName: 'Grade 9-A' },
  { fromClassId: 'c8b', toName: 'Grade 9-A', classTeacherId: 't9' },
  { fromClassId: 'c10', toName: null },
];

describe('names', () => {
  it('bumps the first number in a class name', () => {
    expect(suggestClassName('Grade 8-B')).toBe('Grade 9-B');
    expect(suggestClassName('Standard 10 A')).toBe('Standard 11 A');
    expect(suggestClassName('Nursery')).toBe('Nursery');
  });
  it('bumps both years of a year name', () => {
    expect(suggestYearName('2025-26')).toBe('2026-27');
    expect(suggestYearName('2099-00')).toBe('2100-01');
    expect(suggestYearName('2025-2026')).toBe('2026-2027');
    expect(suggestYearName('Year A')).toBe('Year A (next)');
  });
  it('moves the dates one year on', () => {
    const next = suggestNextYear({ name: '2025-26', startsOn: new Date('2025-06-01T00:00:00Z'), endsOn: new Date('2026-03-31T00:00:00Z') });
    expect(next.startsOn.toISOString()).toBe('2026-06-01T00:00:00.000Z');
    expect(next.endsOn.toISOString()).toBe('2027-03-31T00:00:00.000Z');
  });
});

describe('planPromotion', () => {
  it('moves students up, and the final class (no target) leaves', () => {
    const { moves } = planPromotion(classes, students, mappings, new Map());
    expect(moves.map((m) => [m.studentId, m.outcome, m.targetName])).toEqual([
      ['s1', 'promote', 'Grade 9-A'],
      ['s2', 'promote', 'Grade 9-A'],
      ['s3', 'promote', 'Grade 9-A'],
      ['s4', 'leave', null],
      ['s5', 'leave', null],
    ]);
  });

  it('merges classes into one target and lets an explicit class teacher win', () => {
    const { targets } = planPromotion(classes, students, mappings, new Map());
    expect([...targets.keys()]).toEqual(['Grade 9-A']);
    expect(targets.get('Grade 9-A')).toEqual({ classTeacherId: 't1', copyFromClassId: 'c8a' });
    const own = planPromotion(classes, students, [{ ...mappings[0]!, classTeacherId: 't7' }, mappings[1]!, mappings[2]!], new Map());
    expect(own.targets.get('Grade 9-A')?.classTeacherId).toBe('t7');
  });

  it('a repeating student goes to a class with the OLD name, created with the old teacher', () => {
    const { moves, targets } = planPromotion(classes, students, mappings, new Map([['s2', 'repeat']]));
    expect(moves.find((m) => m.studentId === 's2')).toMatchObject({ outcome: 'repeat', targetName: 'Grade 8-A' });
    expect(targets.get('Grade 8-A')).toEqual({ classTeacherId: 't1', copyFromClassId: 'c8a' });
  });

  it('a student of the final class can repeat; a student of another class can leave', () => {
    const { moves, targets } = planPromotion(classes, students, mappings, new Map([['s4', 'repeat'], ['s1', 'leave']]));
    expect(moves.find((m) => m.studentId === 's4')).toMatchObject({ outcome: 'repeat', targetName: 'Grade 10' });
    expect(moves.find((m) => m.studentId === 's1')).toMatchObject({ outcome: 'leave', targetName: null });
    expect(targets.has('Grade 10')).toBe(true);
  });

  it('ignores students of classes that are not in the list', () => {
    const { moves } = planPromotion(classes, [...students, { studentId: 'x', classId: 'gone' }], mappings, new Map());
    expect(moves.some((m) => m.studentId === 'x')).toBe(false);
  });
});
