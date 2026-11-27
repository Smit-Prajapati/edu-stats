export type EntryStatus = 'present' | 'absent' | 'not_evaluated';

export interface ScoreInput {
  id: string;
  /** null = nothing entered yet. */
  status: EntryStatus | null;
  marks: number | null;
}

export interface ScoreRow {
  percentage: number | null;
  /** Competition ranking: ties share a rank and the next rank is skipped (1, 2, 2, 4). */
  rank: number | null;
}

export interface TestStats {
  /** Students with marks counted in the statistics. */
  scored: number;
  absent: number;
  notEvaluated: number;
  /** Students with nothing entered yet. */
  pending: number;
  average: number | null;
  averagePercentage: number | null;
  highest: number | null;
  lowest: number | null;
  distribution: { label: string; count: number }[];
}

const round2 = (n: number) => Math.round(n * 100) / 100;

const BANDS = [
  { label: 'Below 40%', min: 0 },
  { label: '40–59%', min: 40 },
  { label: '60–79%', min: 60 },
  { label: '80–100%', min: 80 },
];

/**
 * Ranks and statistics for one test. Only students marked "present" with marks are ranked and
 * counted; absent / not-evaluated students never lower the average and are never ranked last.
 */
export function computeResults(inputs: ScoreInput[], maxMarks: number) {
  const scored = inputs.filter((i) => i.status === 'present' && i.marks !== null) as (ScoreInput & { marks: number })[];
  const ordered = [...scored].sort((a, b) => b.marks - a.marks);

  const rows = new Map<string, ScoreRow>();
  ordered.forEach((s, index) => {
    const previous = ordered[index - 1];
    const rank = previous && previous.marks === s.marks ? rows.get(previous.id)!.rank! : index + 1;
    rows.set(s.id, { percentage: round2((s.marks / maxMarks) * 100), rank });
  });
  for (const i of inputs) if (!rows.has(i.id)) rows.set(i.id, { percentage: null, rank: null });

  const total = scored.reduce((sum, s) => sum + s.marks, 0);
  const average = scored.length ? round2(total / scored.length) : null;

  const stats: TestStats = {
    scored: scored.length,
    absent: inputs.filter((i) => i.status === 'absent').length,
    notEvaluated: inputs.filter((i) => i.status === 'not_evaluated').length,
    pending: inputs.filter((i) => i.status === null).length,
    average,
    averagePercentage: average === null ? null : round2((average / maxMarks) * 100),
    highest: ordered[0]?.marks ?? null,
    lowest: ordered.at(-1)?.marks ?? null,
    distribution: BANDS.map((band, i) => ({
      label: band.label,
      count: scored.filter((s) => {
        const pct = (s.marks / maxMarks) * 100;
        return pct >= band.min && (i === BANDS.length - 1 || pct < BANDS[i + 1]!.min);
      }).length,
    })),
  };

  return { rows, stats };
}
