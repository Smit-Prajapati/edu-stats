/** "+5" / "−3" (a real minus sign) / "0": points as shown in ledgers. */
export const signedPoints = (points: number): string => (points > 0 ? `+${points}` : points < 0 ? `−${Math.abs(points)}` : '0');

/** Whether the same id list (order ignored) is already what we have: avoids resetting state on identical data. */
export const sameIds = (a: string[], b: string[]): boolean => a.length === b.length && [...a].sort().every((id, i) => id === [...b].sort()[i]);

/** Tiers in the order people expect: highest threshold first for bands, best rank first for rank bonuses. */
export const sortBands = <T extends { minPercent: number }>(tiers: T[]): T[] => [...tiers].sort((x, y) => y.minPercent - x.minPercent);
export const sortRanks = <T extends { rank: number }>(tiers: T[]): T[] => [...tiers].sort((x, y) => x.rank - y.rank);
