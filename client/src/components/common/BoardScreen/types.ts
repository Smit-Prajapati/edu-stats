/** A ranked student as the board draws them. Points and rank only: never marks. */
export interface RankedEntry {
  rank: number;
  name: string;
  /** The student's photo, or null/missing for initials. */
  photoUrl?: string | null;
  className: string;
  points: number;
}

export interface AchievementEntry {
  name: string;
  photoUrl?: string | null;
  className: string;
  title: string;
  description: string;
}

/** A line of the "Everyone" slide: who and which class. No rank, points or marks exist on this type. */
export interface StudentEntry {
  name: string;
  photoUrl?: string | null;
  className: string;
}
