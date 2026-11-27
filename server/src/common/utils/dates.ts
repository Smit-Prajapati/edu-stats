/** Midnight (UTC) at the start of the given day. Test dates are whole days, so "today" still counts as not past. */
export function startOfDay(now: Date): Date {
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
}
