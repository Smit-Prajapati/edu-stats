import LinearProgress from '@mui/material/LinearProgress';
import { styled, transient } from '@/styles/styled';

interface ProgressBarProps {
  /** 0 to 100. */
  value: number;
  /** Accessible name, e.g. "40 to 60 percent: 5 students". */
  label: string;
  tone?: 'primary' | 'success' | 'danger';
}

const Bar = styled(LinearProgress, { shouldForwardProp: transient })<{ $tone: NonNullable<ProgressBarProps['tone']> }>(({ theme, $tone }) => ({
  height: 10,
  borderRadius: theme.app.radius.pill,
  backgroundColor: theme.app.colors.surfaceSunken,
  '& .MuiLinearProgress-bar': {
    borderRadius: theme.app.radius.pill,
    backgroundColor: theme.app.colors[$tone],
  },
}));

/** Horizontal bar for a percentage (Material UI LinearProgress). */
export function ProgressBar({ value, label, tone = 'primary' }: ProgressBarProps) {
  return <Bar variant="determinate" value={Math.max(0, Math.min(100, value))} aria-label={label} $tone={tone} />;
}
