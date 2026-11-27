import { describe, expect, it } from 'vitest';
import { buildSlides, nextSlideIndex, scopeLabel, slideDurations } from './board';

const six = [
  { id: 'a', name: 'Grade 6-A' },
  { id: 'b', name: 'Grade 6-B' },
  { id: 'c', name: 'Grade 6-C' },
];

const keys = (slides: ReturnType<typeof buildSlides>) => slides.map((s) => s.key);

describe('buildSlides', () => {
  it('both: together first, then each class, then improved and achievements', () => {
    const slides = buildSlides({ show: 'both', allClasses: false, classes: six });
    expect(keys(slides)).toEqual(['combined', 'class:a', 'class:b', 'class:c', 'improved', 'achievements', 'students']);
  });

  it('together: one board over the classes', () => {
    expect(keys(buildSlides({ show: 'combined', allClasses: false, classes: six }))).toEqual(['combined', 'improved', 'achievements', 'students']);
  });

  it('per class: one slide per class and no combined board', () => {
    expect(keys(buildSlides({ show: 'perClass', allClasses: false, classes: six }))).toEqual([
      'class:a',
      'class:b',
      'class:c',
      'improved',
      'achievements',
      'students',
    ]);
  });

  it('adds one leaderboard slide per subject with points, after the class slides and before most improved', () => {
    const subjects = [
      { id: 'm', name: 'Maths' },
      { id: 's', name: 'Science' },
    ];
    const slides = buildSlides({ show: 'combined', allClasses: false, classes: six }, true, subjects);
    expect(keys(slides)).toEqual(['combined', 'subject:m', 'subject:s', 'improved', 'achievements', 'students']);
    expect(slides[1]).toMatchObject({ kind: 'leaderboard', title: 'Maths', subjectId: 'm' });
    expect(slides[1]).not.toHaveProperty('classId');
  });

  it('ends with the "Everyone" slide, which is not a leaderboard', () => {
    const slides = buildSlides({ show: 'both', allClasses: false, classes: six });
    expect(slides.at(-1)).toMatchObject({ key: 'students', kind: 'students' });
  });

  it('leaves the "Everyone" slide out when the board has no students', () => {
    expect(keys(buildSlides({ show: 'combined', allClasses: false, classes: six }, false))).toEqual(['combined', 'improved', 'achievements']);
  });

  it('a single-class board shows just that class, whatever the setting', () => {
    for (const show of ['combined', 'perClass', 'both'] as const) {
      const slides = buildSlides({ show, allClasses: false, classes: [six[0]!] });
      expect(keys(slides)).toEqual(['class:a', 'improved', 'achievements', 'students']);
      expect(slides[0]).toMatchObject({ kind: 'leaderboard', classId: 'a', subtitle: 'Grade 6-A' });
    }
  });

  it('has no slides without classes (nothing to show)', () => {
    expect(buildSlides({ show: 'both', allClasses: true, classes: [] })).toEqual([]);
  });

  it('only class slides carry a class id, so the combined slide asks for the whole board', () => {
    const slides = buildSlides({ show: 'both', allClasses: true, classes: six });
    const combined = slides.find((s) => s.key === 'combined');
    expect(combined && 'classId' in combined ? combined.classId : undefined).toBeUndefined();
  });
});

describe('scopeLabel', () => {
  it('names the whole school, a few classes, or counts many', () => {
    expect(scopeLabel({ allClasses: true, classes: six })).toBe('Whole school');
    expect(scopeLabel({ allClasses: false, classes: six.slice(0, 2) })).toBe('Grade 6-A, Grade 6-B');
    expect(scopeLabel({ allClasses: false, classes: [...six, { id: 'd', name: 'Grade 6-D' }] })).toBe('4 classes');
  });
});

describe('nextSlideIndex', () => {
  it('wraps around and stays put with one slide', () => {
    expect(nextSlideIndex(0, 3)).toBe(1);
    expect(nextSlideIndex(2, 3)).toBe(0);
    expect(nextSlideIndex(0, 1)).toBe(0);
    expect(nextSlideIndex(0, 0)).toBe(0);
  });
});

describe('slideDurations', () => {
  const slides = buildSlides({ show: 'combined', allClasses: false, classes: six });

  it('gives every slide the board time when the roster fits one screen', () => {
    expect(slideDurations(slides, 15, 10)).toEqual([15, 15, 15, 15]);
  });

  it('keeps the "Everyone" slide longer when there are more students than fit, and only that slide', () => {
    expect(slideDurations(slides, 15, 40)).toEqual([15, 15, 15, 60]);
  });
});
