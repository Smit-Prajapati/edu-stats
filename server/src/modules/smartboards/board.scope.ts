/** A class as the board sees it. */
export interface ClassRef {
  id: string;
  name: string;
}

/**
 * Which classes a board may show: the classes it was set up with, limited to the CURRENT year's classes (so a board
 * set up last year simply shows nothing until it is edited). No classes configured = the whole school.
 * The board never takes class ids from a request: everything is limited to this list on the server.
 */
export function classesInScope(configuredIds: readonly string[], currentYearClasses: readonly ClassRef[]): ClassRef[] {
  if (configuredIds.length === 0) return [...currentYearClasses];
  const wanted = new Set(configuredIds);
  return currentYearClasses.filter((c) => wanted.has(c.id));
}

/** Removes repeated ids but keeps the order. */
export const uniqueIds = (ids: readonly string[]) => [...new Set(ids)];
