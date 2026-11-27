import type { RankedEntry } from '@/components/common/BoardScreen/types';

/** How many students to put on each of the three podium places when previewing the layout. */
export interface PreviewCounts {
  first: number;
  second: number;
  third: number;
}

export const PREVIEW_MAX = 12;
export const PREVIEW_DEFAULT: PreviewCounts = { first: 1, second: 1, third: 1 };

/** Keeps a typed value a whole number from 0 to the maximum (empty or nonsense becomes 0). */
export const clampCount = (value: string | number): number => {
  const n = Math.floor(Number(value));
  return Number.isFinite(n) ? Math.min(Math.max(n, 0), PREVIEW_MAX) : 0;
};

/** Made-up names, some long on purpose, so a preview shows how names wrap. No real student is used. */
const NAMES = [
  'Aarav Patel', 'Diya Shah', 'Vihaan Mehta', 'Anaya Desai', 'Kabir Joshi', 'Myra Trivedi', 'Reyansh Parmar', 'Saanvi Rao',
  'Arjun Chaudhary', 'Ishita Nair', 'Advait Kulkarni-Deshpande', 'Kiara Banerjee', 'Vivaan Sharma', 'Riya Gupta', 'Ayaan Khan',
  'Navya Reddy', 'Krish Solanki', 'Aadhya Pandya', 'Dev Thakkar', 'Tara Bhatt', 'Yash Vora', 'Mira Iyer', 'Rudra Singh',
  'Anvi Kapoor', 'Om Prajapati', 'Zara Sheikh', 'Harsh Raval', 'Pari Dave', 'Neel Modi', 'Siya Amin', 'Rohan Das',
  'Ira Menon', 'Jay Barot', 'Kavya Suthar', 'Parth Gohil', 'Nisha Rana', 'Darsh Jani', 'Esha Panchal', 'Manav Oza', 'Ruhi Naik',
];

/**
 * Fake ranked rows for the layout test: `first` students on the top score, `second` on the next, `third` on the one
 * after. Ranks are 1, 2 and 3, as the real board sends them.
 */
export function previewRows(counts: PreviewCounts, className = 'Grade 6-A'): RankedEntry[] {
  const rows: RankedEntry[] = [];
  [counts.first, counts.second, counts.third].forEach((size, place) => {
    for (let i = 0; i < size; i++) {
      rows.push({ rank: place + 1, name: NAMES[rows.length % NAMES.length]!, photoUrl: null, className, points: 100 - place * 7 });
    }
  });
  return rows;
}
