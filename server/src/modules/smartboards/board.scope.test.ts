import { describe, expect, it } from 'vitest';
import { classesInScope, uniqueIds } from './board.scope';

const classes = [
  { id: 'a', name: 'Grade 6-A' },
  { id: 'b', name: 'Grade 6-B' },
  { id: 'c', name: 'Grade 6-C' },
];

describe('classesInScope', () => {
  it('shows the whole school when no classes are chosen', () => {
    expect(classesInScope([], classes)).toEqual(classes);
  });

  it('limits a board to its own classes, in the school order', () => {
    expect(classesInScope(['c', 'a'], classes).map((c) => c.id)).toEqual(['a', 'c']);
  });

  it('ignores classes that are not in the current year', () => {
    expect(classesInScope(['old-year-class', 'b'], classes).map((c) => c.id)).toEqual(['b']);
  });

  it('shows nothing (not everything) when all chosen classes are gone', () => {
    expect(classesInScope(['old-year-class'], classes)).toEqual([]);
  });
});

describe('uniqueIds', () => {
  it('drops repeats and keeps the order', () => {
    expect(uniqueIds(['b', 'a', 'b', 'c', 'a'])).toEqual(['b', 'a', 'c']);
  });
});
