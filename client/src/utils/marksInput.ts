import type { EntryStatus, StudentMark } from '@/types/domain';

/** What a marks cell holds: a number, "A" (absent), "NE" (not evaluated) or empty (not entered). */
export type ParsedCell =
  | { ok: true; status: EntryStatus | null; marks: number | null }
  | { ok: false };

const ABSENT = /^(a|ab|abs|absent)$/i;
const NOT_EVALUATED = /^(n|ne|na|not\s*evaluated)$/i;
const NUMBER = /^\d+(\.\d{1,2})?$/;

export function parseCell(text: string, maxMarks: number): ParsedCell {
  const value = text.trim();
  if (value === '') return { ok: true, status: null, marks: null };
  if (ABSENT.test(value)) return { ok: true, status: 'absent', marks: null };
  if (NOT_EVALUATED.test(value)) return { ok: true, status: 'not_evaluated', marks: null };
  if (NUMBER.test(value)) {
    const marks = Number(value);
    return marks <= maxMarks ? { ok: true, status: 'present', marks } : { ok: false };
  }
  return { ok: false };
}

/** The text shown in a cell for a stored entry. */
export function cellText(student: Pick<StudentMark, 'status' | 'marks'>): string {
  if (student.status === 'absent') return 'A';
  if (student.status === 'not_evaluated') return 'NE';
  return student.marks === null ? '' : String(student.marks);
}

/** Splits pasted spreadsheet text (rows by newline, columns by tab) and returns the first column of each row. */
export function parsePastedColumn(text: string): string[] {
  const rows = text.replace(/\r/g, '').split('\n');
  while (rows.length > 0 && rows[rows.length - 1]!.trim() === '') rows.pop();
  return rows.map((row) => row.split('\t')[0]!.trim());
}
