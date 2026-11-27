import type { BoardConfig, BoardShow, BoardSubject } from '@/types/domain';
import { everyoneSeconds } from './boardLayout';

export const SHOW_LABELS: Record<BoardShow, string> = {
  combined: 'Together',
  perClass: 'One slide per class',
  both: 'Together and per class',
};

export type BoardSlide =
  | { key: string; kind: 'leaderboard'; title: string; subtitle: string; classId?: string; subjectId?: string }
  | { key: string; kind: 'improved'; title: string; subtitle: string }
  | { key: string; kind: 'achievements'; title: string; subtitle: string }
  | { key: string; kind: 'students'; title: string; subtitle: string };

type SlideConfig = Pick<BoardConfig, 'show' | 'allClasses' | 'classes'>;

/** "Whole school", "Grade 6-A", "Grade 6-A, Grade 6-B" or "5 classes". */
export function scopeLabel({ allClasses, classes }: Pick<BoardConfig, 'allClasses' | 'classes'>): string {
  if (allClasses) return 'Whole school';
  if (classes.length <= 3) return classes.map((c) => c.name).join(', ');
  return `${classes.length} classes`;
}

/**
 * The slides a board rotates through, in order.
 * - Together: one board over all its classes. One slide per class: top 10 of each. Both: together first, then each class.
 * - A board with a single class just shows that class (together would repeat it).
 * - Then one slide per subject that has points (`subjects`), over the board's classes together, same layout as the first.
 * - Then most improved and recent achievements, over the board's classes together.
 * - Last, "Everyone": all the board's students, alphabetical, with a kind message. It is not a ranking. Left out when
 *   the board has no students (`hasStudents` false).
 * - No classes (an empty school, or all of a board's classes are gone) = no slides.
 */
export function buildSlides(config: SlideConfig, hasStudents = true, subjects: readonly BoardSubject[] = []): BoardSlide[] {
  const { classes } = config;
  if (classes.length === 0) return [];
  const scope = scopeLabel(config);

  const slides: BoardSlide[] = [];
  if (classes.length === 1) {
    slides.push({ key: `class:${classes[0]!.id}`, kind: 'leaderboard', title: 'Top students', subtitle: classes[0]!.name, classId: classes[0]!.id });
  } else {
    if (config.show !== 'perClass') slides.push({ key: 'combined', kind: 'leaderboard', title: 'Top students', subtitle: scope });
    if (config.show !== 'combined') {
      for (const c of classes) {
        slides.push({ key: `class:${c.id}`, kind: 'leaderboard', title: 'Top students', subtitle: c.name, classId: c.id });
      }
    }
  }
  for (const subject of subjects) {
    slides.push({ key: `subject:${subject.id}`, kind: 'leaderboard', title: subject.name, subtitle: `Top students · ${scope}`, subjectId: subject.id });
  }
  slides.push({ key: 'improved', kind: 'improved', title: 'Most improved', subtitle: `Last 30 days · ${scope}` });
  slides.push({ key: 'achievements', kind: 'achievements', title: 'New achievements', subtitle: scope });
  if (hasStudents) slides.push({ key: 'students', kind: 'students', title: 'Our students', subtitle: scope });
  return slides;
}

/** How long each slide stays, in seconds: the board's own time, or longer for the "Everyone" slide when it scrolls. */
export function slideDurations(slides: readonly BoardSlide[], baseSeconds: number, studentCount: number): number[] {
  return slides.map((slide) => (slide.kind === 'students' ? everyoneSeconds(studentCount, baseSeconds) : baseSeconds));
}

/** The slide after `current`, wrapping around to the first. Pure so it can be tested. */
export const nextSlideIndex = (current: number, count: number) => (count <= 1 ? 0 : (current + 1) % count);
