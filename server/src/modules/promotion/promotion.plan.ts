export type Outcome = 'promote' | 'repeat' | 'leave';

export interface PlanStudent {
  studentId: string;
  classId: string;
}

export interface PlanClass {
  id: string;
  name: string;
  classTeacherId: string;
}

export interface ClassMapping {
  fromClassId: string;
  /** The class they move to; null = the final class, its students graduate (leave the school). */
  toName: string | null;
  /** Overrides the class teacher of the target class (default: the teacher of the old class). */
  classTeacherId?: string;
}

export interface Move {
  studentId: string;
  fromClassId: string;
  outcome: Outcome;
  /** The class (by name) in the new year; null when the student leaves. */
  targetName: string | null;
}

export interface Plan {
  moves: Move[];
  /** Every class the new year needs: name → who leads it and which old class its subjects are copied from. */
  targets: Map<string, { classTeacherId: string; copyFromClassId: string }>;
}

/**
 * Turns the principal's choices into moves. Pure: no database, so every rule here is easy to test.
 * - A class maps to a new name (promote) or to nothing (the final class: everyone leaves).
 * - A student marked "repeat" goes to a class with the OLD name in the new year; "leave" leaves the school.
 * - Several old classes may map to one new name (merge); the class is then created once.
 */
export function planPromotion(
  classes: PlanClass[],
  students: PlanStudent[],
  mappings: ClassMapping[],
  exceptions: Map<string, 'repeat' | 'leave'>,
): Plan {
  const classById = new Map(classes.map((c) => [c.id, c]));
  const mapping = new Map(mappings.map((m) => [m.fromClassId, m]));
  const targets: Plan['targets'] = new Map();

  // Chosen targets first, so an explicit class teacher always wins over the default given to a repeating class.
  for (const m of mappings) {
    const from = classById.get(m.fromClassId);
    if (!from || m.toName === null || targets.has(m.toName)) continue;
    targets.set(m.toName, { classTeacherId: m.classTeacherId ?? from.classTeacherId, copyFromClassId: from.id });
  }

  const moves: Move[] = [];
  for (const s of students) {
    const from = classById.get(s.classId);
    const m = mapping.get(s.classId);
    if (!from || !m) continue;
    const exception = exceptions.get(s.studentId);
    const outcome: Outcome = exception ?? (m.toName === null ? 'leave' : 'promote');
    const targetName = outcome === 'leave' ? null : outcome === 'repeat' ? from.name : m.toName;
    if (targetName !== null && !targets.has(targetName)) {
      targets.set(targetName, { classTeacherId: from.classTeacherId, copyFromClassId: from.id });
    }
    moves.push({ studentId: s.studentId, fromClassId: s.classId, outcome, targetName });
  }
  return { moves, targets };
}
