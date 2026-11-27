import { boardConfig } from '@/config/boardConfig';

/** A ranked row as far as the layout cares. */
interface Ranked {
  rank: number;
}

export type PodiumPosition = 'left' | 'center' | 'right';
export type PodiumTier = 1 | 2 | 3;

/** Everyone who shares one place on the podium: they stand side by side on the same block. */
export interface PodiumPlace<T> {
  position: PodiumPosition;
  /** Which block and photo size: 1 = the tallest (winner), 3 = the lowest. */
  tier: PodiumTier;
  rows: T[];
}

const POSITION_OF: Record<PodiumTier, PodiumPosition> = { 1: 'center', 2: 'left', 3: 'right' };
/** Left to right on the stage: second, first, third. */
const DISPLAY_ORDER: PodiumTier[] = [2, 1, 3];

const tierOf = (rank: number): PodiumTier => (rank <= 1 ? 1 : rank === 2 ? 2 : 3);

/**
 * Splits a ranked list for the podium slide. Students who tie share one place and stand side by side on its block, so
 * nobody who earned a place is left off. To keep the podium readable, a crowded place ends it: when more students share
 * a place than `boardConfig.podium.maxSharing` allows (more than 3 on 1st, more than 2 on 2nd), that place is still shown
 * with all of its students, but the places after it are not drawn on the podium. Their students go to the list beside it
 * instead, with their ranks, so nobody disappears. Everyone else, up to rank `maxRows`, is in the list too. The cut is by
 * rank, never by count, so a tie is never split. Only the top of the ranking is shown: a board never shows the bottom.
 */
export function splitRanked<T extends Ranked>(
  rows: readonly T[],
  places: number = boardConfig.podiumPlaces,
  maxRows: number = boardConfig.rankedRows,
): { podium: PodiumPlace<T>[]; rest: T[] } {
  const ordered = [...rows].sort((a, b) => a.rank - b.rank).filter((r) => r.rank <= maxRows);
  const shown: PodiumPlace<T>[] = [];
  for (const tier of [1, 2, 3] as const) {
    if (tier > Math.min(places, 3)) break;
    const group = ordered.filter((r) => tierOf(r.rank) === tier && r.rank <= Math.min(places, 3));
    if (group.length === 0) continue;
    shown.push({ position: POSITION_OF[tier], tier, rows: group });
    if (group.length > boardConfig.podium.maxSharing[tier]) break; // a crowded place is the last one drawn
  }
  const onPodium = new Set(shown.flatMap((p) => p.rows));
  const podium = DISPLAY_ORDER.flatMap((tier) => shown.filter((p) => p.tier === tier));
  return { podium, rest: ordered.filter((r) => !onPodium.has(r)) };
}

/** Photo diameter and block height (both in vh) for a podium tier. */
export function podiumSizes(tier: PodiumTier, sharing = 1): { photoVh: number; blockVh: number; scale: number } {
  const scale = boardConfig.podium.crowdScale[Math.min(Math.max(sharing, 1), 4) as 1 | 2 | 3 | 4];
  return { photoVh: boardConfig.podium.photo[tier] * scale, blockVh: boardConfig.podium.block[tier], scale };
}

/** How long the "Everyone" slide stays: the normal time, or longer (up to the cap) when the students need to scroll. */
export function everyoneSeconds(
  count: number,
  baseSeconds: number,
  perScreen: number = boardConfig.everyone.studentsPerScreen,
  maxSeconds: number = boardConfig.everyone.maxSeconds,
): number {
  if (count <= perScreen) return baseSeconds;
  const screens = Math.ceil(count / perScreen);
  return Math.max(baseSeconds, Math.min(maxSeconds, baseSeconds * screens));
}

/** The message to show at a given tick; they take turns in order and wrap around. Empty when there are none. */
export function messageAt(messages: readonly string[], tick: number): string {
  if (messages.length === 0) return '';
  return messages[((tick % messages.length) + messages.length) % messages.length]!;
}

/**
 * Seconds for one full cycle (rest, scroll down, rest) of a list that overflows by `distance` pixels, scrolling at
 * `pixelsPerSecond` but never faster than `minPassSeconds` for the whole move, with `restShare` at each end.
 */
export function scrollCycleSeconds(
  distance: number,
  pixelsPerSecond: number = boardConfig.autoScroll.pixelsPerSecond,
  restShare: number = boardConfig.autoScroll.restShare,
  minPassSeconds: number = boardConfig.autoScroll.minPassSeconds,
): number {
  if (distance <= 0) return 0;
  const moving = Math.max(minPassSeconds, distance / pixelsPerSecond);
  return moving / (1 - 2 * restShare);
}

/** How one place of the podium is laid out: its students in a grid of `cols` columns and `rows` rows. */
export interface PlaceLayout {
  cols: number;
  rows: number;
  /** Side of each student's square photo, in pixels. */
  photoPx: number;
}

export interface StageSize {
  width: number;
  height: number;
  /** One vh in pixels (the board sizes its type and spacing from the screen height). */
  vh: number;
}

/** Share of the stage width a place gets: grows with the number of students, but not in step with it (they can wrap). */
export const placeWeight = (tier: PodiumTier, students: number) => Math.sqrt(students) * boardConfig.podium.photo[tier];

/** The winner's crown is this share of the photo's side, and it sits above the photo of every student of that place. */
export const CROWN_SHARE = 0.28;

/**
 * Works out, for every place, how many rows and columns its students stand in and how big their photos are. A place with
 * many students wraps into several rows (instead of one tiny row) whenever that makes the photos bigger, so the space
 * above a crowded block is used. Everything is measured in pixels from the real stage size, so nothing overflows.
 * `showClass` leaves room for the class name under each student.
 *
 * The height of what stands around a photo (frame, name, points, gaps) is estimated from the type sizes. The screen can
 * measure it for real (`fixedPx`, per place, in the same order as `places`: a student's whole height minus what grows
 * with the photo, see `photoShare`); then that measurement is used instead of the estimate.
 */
export function podiumLayout<T>(
  places: readonly PodiumPlace<T>[],
  stage: StageSize,
  showClass: boolean,
  fixedPx: readonly (number | undefined)[] = [],
): PlaceLayout[] {
  const { width, height, vh } = stage;
  const cfg = boardConfig.podium;
  const totalWeight = places.reduce((sum, p) => sum + placeWeight(p.tier, p.rows.length), 0) || 1;
  const usable = Math.max(width - vh * cfg.gapVh * Math.max(places.length - 1, 0), 0);
  const ring = vh * 1.2 + 6; // the frame around a photo: padding plus border
  const cellGap = vh * cfg.cellGapVh;

  return places.map(({ tier, rows }, index) => {
    const n = rows.length;
    const placeWidth = (usable * placeWeight(tier, n)) / totalWeight;
    const scale = Math.max(cfg.crowdScale[Math.min(Math.max(n, 1), 4) as 1 | 2 | 3 | 4], 0.7);
    // Name (up to two lines), points and the gaps between them, in vh; the winner's type is a little bigger.
    const textVh = ((tier === 1 ? 3.6 : 2.8) * 2.3 + (tier === 1 ? 4.2 : 3.2) * 1.2 + 2.4) * scale + (showClass ? 2.2 : 0);
    // Everything around the photo that does not grow with it, per row (the spacing between the parts adds a little).
    const fixed = fixedPx[index] ?? ring + (textVh + 1.5) * vh;
    const grow = photoShare(tier);
    // The block takes its height from the bottom. A small safety margin so rounding never pushes the top row out.
    const areaHeight = (height - cfg.block[tier] * vh) * (fixedPx[index] === undefined ? 0.94 : 0.985);
    const base = cfg.photo[tier] * vh;

    let best: PlaceLayout = { cols: n, rows: 1, photoPx: 0 };
    for (let rowCount = 1; rowCount <= Math.min(n, cfg.maxRows); rowCount++) {
      const cols = Math.ceil(n / rowCount);
      const byWidth = placeWidth / cols - cellGap - ring;
      const byHeight = (areaHeight / rowCount - fixed) / grow;
      const photoPx = Math.max(Math.min(base, byWidth, byHeight), cfg.minPhotoVh * vh);
      if (photoPx > best.photoPx + 0.5) best = { cols, rows: rowCount, photoPx: Math.floor(photoPx) };
    }
    return best;
  });
}

/** How much taller a student gets for every pixel of photo: the winner has a crown above each photo that grows with it. */
export const photoShare = (tier: PodiumTier) => (tier === 1 ? 1 + CROWN_SHARE : 1);
