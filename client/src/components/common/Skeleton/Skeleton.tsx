import MuiSkeleton from '@mui/material/Skeleton';

interface SkeletonProps {
  /** CSS size, e.g. "8rem". Default: full width. */
  width?: string;
  height?: string;
  /** Circle (avatars) instead of a rounded bar. */
  round?: boolean;
}

/** Loading placeholder for data (Material UI Skeleton). Fixed labels and controls render for real while loading. */
export function Skeleton({ width = '100%', height = '1rem', round = false }: SkeletonProps) {
  return <MuiSkeleton aria-hidden variant={round ? 'circular' : 'rounded'} width={width} height={height} />;
}
