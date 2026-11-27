import { describe, expect, it } from 'vitest';
import { everyoneSeconds, messageAt, podiumLayout, podiumSizes, scrollCycleSeconds, splitRanked } from './boardLayout';

const row = (rank: number, name = `S${rank}`) => ({ rank, name });
const ranks = (rows: { rank: number }[]) => rows.map((r) => r.rank);

describe('splitRanked (podium and list)', () => {
  const ten = Array.from({ length: 10 }, (_, i) => row(i + 1));

  it('puts the winner in the middle, second on the left and third on the right', () => {
    const { podium } = splitRanked(ten);
    expect(podium.map((p) => [p.position, ranks(p.rows)])).toEqual([
      ['left', [2]],
      ['center', [1]],
      ['right', [3]],
    ]);
  });

  it('sends ranks 4 to 10 to the list, in order', () => {
    expect(ranks(splitRanked(ten).rest)).toEqual([4, 5, 6, 7, 8, 9, 10]);
  });

  it('never shows ranks below the top 10 (the top of the ranking only)', () => {
    const many = Array.from({ length: 25 }, (_, i) => row(i + 1));
    const { podium, rest } = splitRanked(many);
    expect(podium.flatMap((p) => p.rows).length + rest.length).toBe(10);
    expect(Math.max(...rest.map((r) => r.rank))).toBe(10);
  });

  it('makes the winner the tallest and the others a tier lower each', () => {
    expect(splitRanked(ten).podium.map((p) => [p.rows[0]!.rank, p.tier])).toEqual([
      [2, 2],
      [1, 1],
      [3, 3],
    ]);
  });

  it('shows up to three tied students on 1st place and still draws 2nd and 3rd', () => {
    const { podium, rest } = splitRanked([row(1, 'A'), row(1, 'B'), row(1, 'C'), row(2, 'D'), row(3, 'E'), row(4, 'F')]);
    expect(podium.map((p) => [p.position, p.rows.map((r) => r.name)])).toEqual([
      ['left', ['D']],
      ['center', ['A', 'B', 'C']],
      ['right', ['E']],
    ]);
    expect(rest.map((r) => r.name)).toEqual(['F']);
  });

  it('more than three on 1st: only 1st is on the podium, with all of them, and the other places go to the list', () => {
    const { podium, rest } = splitRanked([row(1, 'A'), row(1, 'B'), row(1, 'C'), row(1, 'D'), row(1, 'E'), row(2, 'F'), row(2, 'G'), row(3, 'H')]);
    expect(podium.map((p) => [p.position, p.rows.map((r) => r.name)])).toEqual([['center', ['A', 'B', 'C', 'D', 'E']]]);
    expect(rest.map((r) => [r.name, r.rank])).toEqual([['F', 2], ['G', 2], ['H', 3]]);
  });

  it('more than two on 2nd: 1st and 2nd are on the podium and 3rd goes to the list', () => {
    const { podium, rest } = splitRanked([row(1, 'A'), row(2, 'B'), row(2, 'C'), row(2, 'D'), row(3, 'E'), row(4, 'F')]);
    expect(podium.map((p) => [p.position, p.rows.map((r) => r.name)])).toEqual([
      ['left', ['B', 'C', 'D']],
      ['center', ['A']],
    ]);
    expect(rest.map((r) => [r.name, r.rank])).toEqual([['E', 3], ['F', 4]]);
  });

  it('two on 2nd is still fine, and a crowd on 3rd (the last place) changes nothing', () => {
    const { podium } = splitRanked([row(1, 'A'), row(2, 'B'), row(2, 'C'), row(3, 'D'), row(3, 'E'), row(3, 'F'), row(3, 'G')]);
    expect(podium.map((p) => [p.position, p.rows.length])).toEqual([
      ['left', 2],
      ['center', 1],
      ['right', 4],
    ]);
  });

  it('keeps tied second and third places on their own blocks (1, 2, 2, 4 and 1, 1, 3)', () => {
    const second = splitRanked([row(1, 'A'), row(2, 'B'), row(2, 'C'), row(4, 'D')]);
    expect(second.podium.map((p) => [p.position, p.rows.map((r) => r.name)])).toEqual([
      ['left', ['B', 'C']],
      ['center', ['A']],
    ]);
    expect(second.rest.map((r) => r.name)).toEqual(['D']);

    const first = splitRanked([row(1, 'A'), row(1, 'B'), row(3, 'C'), row(4, 'D')]);
    expect(first.podium.map((p) => [p.position, p.rows.map((r) => r.name)])).toEqual([
      ['center', ['A', 'B']],
      ['right', ['C']],
    ]);
  });

  it('never splits a tie at the end of the list: everyone sharing a rank inside the top 10 stays', () => {
    const rows = [row(1), row(2), row(3), row(4), row(5), row(6), row(7), row(8), row(9, 'X'), row(9, 'Y'), row(9, 'Z'), row(12, 'gone')];
    const { rest } = splitRanked(rows);
    expect(rest.filter((r) => r.rank === 9).map((r) => r.name)).toEqual(['X', 'Y', 'Z']);
    expect(rest.some((r) => r.name === 'gone')).toBe(false);
  });

  it('fills only the places there are with fewer than three students', () => {
    expect(splitRanked([row(1)]).podium.map((p) => p.position)).toEqual(['center']);
    expect(splitRanked([row(1), row(2)]).podium.map((p) => p.position)).toEqual(['left', 'center']);
    expect(splitRanked([]).podium).toEqual([]);
  });

  it('sorts by rank even when the rows arrive out of order', () => {
    const { podium } = splitRanked([row(3), row(1), row(2)]);
    expect(podium.find((p) => p.position === 'center')?.rows[0]?.rank).toBe(1);
  });
});

describe('podiumSizes', () => {
  it('gets smaller from first to third place, for both the photo and the block', () => {
    const [one, two, three] = [podiumSizes(1), podiumSizes(2), podiumSizes(3)];
    expect(one.photoVh).toBeGreaterThan(two.photoVh);
    expect(two.photoVh).toBeGreaterThan(three.photoVh);
    expect(one.blockVh).toBeGreaterThan(two.blockVh);
    expect(two.blockVh).toBeGreaterThan(three.blockVh);
  });

  it('shrinks the photos a little when several students share a place, so all of them fit', () => {
    expect(podiumSizes(1, 2).photoVh).toBeLessThan(podiumSizes(1, 1).photoVh);
    expect(podiumSizes(1, 4).photoVh).toBeLessThan(podiumSizes(1, 2).photoVh);
    expect(podiumSizes(1, 9).photoVh).toBe(podiumSizes(1, 4).photoVh);
  });
});

describe('everyoneSeconds', () => {
  it('stays the board time while everyone fits on one screen', () => {
    expect(everyoneSeconds(18, 15, 18, 60)).toBe(15);
    expect(everyoneSeconds(0, 15, 18, 60)).toBe(15);
  });

  it('adds one board time for each extra screenful', () => {
    expect(everyoneSeconds(19, 15, 18, 60)).toBe(30);
    expect(everyoneSeconds(40, 15, 18, 60)).toBe(45);
  });

  it('never goes over the cap, and never under the board time', () => {
    expect(everyoneSeconds(300, 15, 18, 60)).toBe(60);
    expect(everyoneSeconds(300, 90, 18, 60)).toBe(90);
  });
});

describe('messageAt', () => {
  const messages = ['a', 'b', 'c'];

  it('takes the messages in turns and wraps around', () => {
    expect([0, 1, 2, 3, 4].map((t) => messageAt(messages, t))).toEqual(['a', 'b', 'c', 'a', 'b']);
  });

  it('is empty when there are no messages', () => {
    expect(messageAt([], 5)).toBe('');
  });
});

describe('scrollCycleSeconds', () => {
  it('does not scroll when everything fits', () => {
    expect(scrollCycleSeconds(0)).toBe(0);
  });

  it('is slower for a longer list at the same speed', () => {
    expect(scrollCycleSeconds(600, 20, 0.1, 1)).toBeGreaterThan(scrollCycleSeconds(300, 20, 0.1, 1));
  });

  it('includes the rests at both ends (moving time is the cycle without them)', () => {
    // 300 px at 30 px/s = 10 s of moving; rests are 10% at each end, so moving is 80% of the cycle.
    expect(scrollCycleSeconds(300, 30, 0.1, 1)).toBeCloseTo(12.5);
  });

  it('never moves faster than the minimum time for a tiny overflow', () => {
    expect(scrollCycleSeconds(10, 30, 0.1, 6)).toBeCloseTo(7.5);
  });
});

describe('podiumLayout (rows and photo sizes)', () => {
  const stage = { width: 1000, height: 600, vh: 9 };
  const place = (tier: 1 | 2 | 3, n: number) => ({
    position: (tier === 1 ? 'center' : tier === 2 ? 'left' : 'right') as 'left' | 'center' | 'right',
    tier,
    rows: Array.from({ length: n }, (_, i) => row(tier, `S${tier}${i}`)),
  });

  it('keeps a single student on one row at the full size', () => {
    const [only] = podiumLayout([place(1, 1)], stage, false);
    expect(only).toMatchObject({ cols: 1, rows: 1 });
  });

  it('wraps a crowded place into more rows when that makes the photos bigger', () => {
    const [two, ten] = podiumLayout([place(1, 3), place(2, 10)], stage, false);
    expect(two!.rows).toBe(1);
    expect(ten!.rows).toBeGreaterThan(1);
    expect(ten!.cols * ten!.rows).toBeGreaterThanOrEqual(10);
  });

  it('gives a crowded place bigger photos than one long row would', () => {
    const [wrapped] = podiumLayout([place(2, 10)], stage, false);
    const oneRow = (stage.width - 9 * 1.2) / 10; // the most one row of ten could be, ignoring frames
    expect(wrapped!.photoPx).toBeGreaterThan(oneRow * 0.5);
    expect(wrapped!.rows).toBeGreaterThan(1);
  });

  it('never makes a photo smaller than the minimum', () => {
    const [crowd] = podiumLayout([place(1, 12), place(2, 12), place(3, 12)], { width: 400, height: 300, vh: 3 }, true);
    expect(crowd!.photoPx).toBeGreaterThanOrEqual(5 * 3);
  });

  it('uses the measured height around the photos: taller text means smaller photos, so rows never outgrow the stage', () => {
    const crowded = [place(1, 3), place(2, 10)];
    const [, estimated] = podiumLayout(crowded, stage, true);
    const [, measured] = podiumLayout(crowded, stage, true, [undefined, 200]);
    expect(measured!.photoPx).toBeLessThan(estimated!.photoPx);
    // Whatever rows were chosen, they fit above the block (the winner's crown is part of the winner's measurement).
    expect(measured!.rows * (measured!.photoPx + 200)).toBeLessThanOrEqual(stage.height - 12 * stage.vh);
  });

  it('counts the crown above every row of the winner, not once', () => {
    const [crowd] = podiumLayout([place(1, 12)], stage, false);
    const rowHeight = crowd!.photoPx * 1.28 + 1.2 * stage.vh + 6; // photo, crown and frame, without the text
    expect(crowd!.rows * rowHeight).toBeLessThan(stage.height - 17 * stage.vh);
  });
});
