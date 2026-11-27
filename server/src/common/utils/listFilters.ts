import { z } from 'zod';
import { GENDER_FILTERS, type Gender, type GenderFilter } from '../constants/gender';

/** Query strings carry lists as comma-separated text: "a,b" becomes ['a', 'b'] and every item is validated. */
export const csvQuery = <T extends z.ZodType>(item: T) =>
  z.preprocess(
    (v) => (typeof v === 'string' && v.trim() ? v.split(',').map((x) => x.trim()).filter(Boolean) : undefined),
    z.array(item).optional(),
  );

export const PERSON_STATUSES = ['active', 'inactive'] as const;
export type PersonStatusFilter = (typeof PERSON_STATUSES)[number];

/**
 * Mongo clause for a multi-select status filter on people. "Inactive" means anything that is not active.
 * Nothing chosen, or both chosen, means no restriction (undefined).
 */
export function personStatusClause(statuses?: PersonStatusFilter[]): 'active' | { $ne: 'active' } | undefined {
  if (!statuses || statuses.length === 0 || statuses.length === PERSON_STATUSES.length) return undefined;
  return statuses[0] === 'active' ? 'active' : { $ne: 'active' };
}

export { GENDER_FILTERS };

/**
 * Mongo clause for a multi-select gender filter. "unspecified" matches people with no gender set (null or missing).
 * Nothing chosen, or everything chosen, means no restriction (undefined).
 */
export function genderClause(genders?: GenderFilter[]): { $in: (Gender | null)[] } | undefined {
  if (!genders || genders.length === 0 || genders.length === GENDER_FILTERS.length) return undefined;
  return { $in: genders.map((g): Gender | null => (g === 'unspecified' ? null : g)) };
}
