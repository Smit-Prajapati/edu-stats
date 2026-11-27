/**
 * Name suggestions for the year-end promotion. They are only starting points: the principal can type anything.
 */

/** "Grade 8-B" → "Grade 9-B", "10 A" → "11 A". A name without a number stays as it is. */
export function suggestClassName(name: string): string {
  return name.replace(/\d+/, (n) => String(Number(n) + 1));
}

const dayMs = 24 * 60 * 60 * 1000;

const addYear = (d: Date) => {
  const next = new Date(d);
  next.setUTCFullYear(next.getUTCFullYear() + 1);
  return next;
};

/** "2025-26" → "2026-27", "2025-2026" → "2026-2027". Anything else gets " (next)" so the name is never a copy. */
export function suggestYearName(name: string): string {
  const m = /^(\d{4})(\D+)(\d{2}|\d{4})$/.exec(name.trim());
  if (!m) return `${name.trim()} (next)`;
  const start = Number(m[1]) + 1;
  const end = m[3]!.length === 4 ? String(Number(m[3]) + 1) : String((Number(m[3]) + 1) % 100).padStart(2, '0');
  return `${start}${m[2]}${end}`;
}

/** The suggested next year: one year after the current one, same length. */
export function suggestNextYear(year: { name: string; startsOn: Date; endsOn: Date }) {
  const startsOn = addYear(year.startsOn);
  const endsOn = addYear(year.endsOn);
  return { name: suggestYearName(year.name), startsOn, endsOn: endsOn.getTime() - startsOn.getTime() < dayMs ? new Date(startsOn.getTime() + 364 * dayMs) : endsOn };
}
