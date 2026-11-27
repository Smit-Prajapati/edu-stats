import { describe, expect, it } from 'vitest';
import { rankClass, startOfDay, upcomingTestFilter, visibleRank } from './me.rules';

describe('upcomingTestFilter (what a student may see as an upcoming test)', () => {
  const now = new Date('2026-11-19T15:30:00Z');
  const filter = upcomingTestFilter({ schoolId: 's1', yearId: 'y1', classId: 'c1' }, now);

  it("is limited to the student's own school, year and class", () => {
    expect(filter).toMatchObject({ schoolId: 's1', academicYearId: 'y1', classId: 'c1' });
  });

  it('includes every unpublished test, with no switch for the teacher to flip', () => {
    expect(filter.status).toBe('draft');
    expect(filter).not.toHaveProperty('visibleToStudents');
  });

  it('counts today as upcoming, whatever the time of day, but not yesterday', () => {
    expect(startOfDay(now).toISOString()).toBe('2026-11-19T00:00:00.000Z');
    expect(filter.date.$gte.toISOString()).toBe('2026-11-19T00:00:00.000Z');
  });
});

describe('visibleRank (a student is never shown a low place)', () => {
  it('shows a good place in a normal class', () => {
    expect(visibleRank(1, 30)).toBe(1);
    expect(visibleRank(10, 30)).toBe(10);
  });

  it('hides anything below 10th place', () => {
    expect(visibleRank(11, 36)).toBeNull();
    expect(visibleRank(30, 36)).toBeNull();
  });

  it('only shows the top half of a small class', () => {
    expect(visibleRank(3, 6)).toBe(3);
    expect(visibleRank(4, 6)).toBeNull();
    expect(visibleRank(2, 3)).toBe(2); // half of 3 rounds up to 2
    expect(visibleRank(3, 3)).toBeNull();
  });

  it('shows nothing when the student is unranked or the group is too small to rank', () => {
    expect(visibleRank(null, 30)).toBeNull();
    expect(visibleRank(1, 2)).toBeNull();
  });
});

describe('rankClass', () => {
  it('ranks every student, most points first, ties sharing a rank and ordered by name', () => {
    const rows = rankClass([
      { name: 'Meera', points: 10 },
      { name: 'Asha', points: 25 },
      { name: 'Zoya', points: 10 },
      { name: 'Ben', points: 0 },
      { name: 'Carl', points: 0 },
    ]);
    expect(rows.map((r) => [r.name, r.rank])).toEqual([
      ['Asha', 1],
      ['Meera', 2],
      ['Zoya', 2],
      ['Ben', 4],
      ['Carl', 4],
    ]);
  });

  it('keeps students with no points in the list and never drops anyone', () => {
    expect(rankClass([{ name: 'A', points: 0 }, { name: 'B', points: 0 }])).toHaveLength(2);
    expect(rankClass([])).toEqual([]);
  });
});
