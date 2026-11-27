import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import { Sparkles } from 'lucide-react';
import { boardConfig } from '@/config/boardConfig';
import { alpha, styled, transient } from '@/styles/styled';
import { boardAccentOf } from '@/styles/themes';
import { boardRow, isSolid, usePhotosSquare } from './boardStyles';
import { Avatar } from '../Avatar/Avatar';
import { EmptyState } from '../EmptyState/EmptyState';
import { Skeleton } from '../Skeleton/Skeleton';
import { AutoScroll } from './AutoScroll';
import { fadeUp, pop, reduceMotion } from './boardMotion';
import type { StudentEntry } from './types';

/*
 * The "Everyone" slide: every student of the board, in alphabetical order, under a kind message. It is deliberately NOT
 * a ranking: there is no rank, no points and no marks anywhere on it (the `StudentEntry` type has none), so nobody can
 * be read as first or last.
 */

const Banner = styled(Box)(({ theme }) => ({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  gap: theme.app.spacing[4],
  padding: `${theme.app.spacing[3]} ${theme.app.spacing[8]}`,
  ...boardRow(theme, 1.3),
  color: theme.app.colors.textStrong,
}));

const BannerIcon = styled(Box)(({ theme }) => ({ display: 'flex', color: boardAccentOf(theme.app).gold, flexShrink: 0 }));

/** The message fades up each time it changes (it is keyed by its text). */
const Message = styled(Typography)(({ theme }) => ({
  fontSize: '3.3vh',
  fontWeight: theme.app.typography.fontWeight.bold,
  lineHeight: theme.app.typography.lineHeight.tight,
  textAlign: 'center',
  animation: `${fadeUp} 700ms cubic-bezier(0.2, 0, 0, 1) both`,
  [reduceMotion]: { animation: 'none' },
}));

const Grid = styled(Box)(({ theme }) => ({
  display: 'grid',
  gridTemplateColumns: `repeat(auto-fill, minmax(${boardConfig.everyone.photoVh * 2}vh, 1fr))`,
  gap: `${theme.app.spacing[5]} ${theme.app.spacing[3]}`,
  padding: `${theme.app.spacing[3]} 0`,
}));

const Cell = styled(Box, { shouldForwardProp: transient })<{ $index: number }>(({ theme, $index }) => ({
  minWidth: 0,
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  gap: theme.app.spacing[1],
  // The first screenful pops in one after another; a long roster does not keep people waiting.
  animation: `${pop} 500ms cubic-bezier(0.2, 0, 0, 1) ${Math.min($index, boardConfig.everyone.studentsPerScreen) * 35 + 200}ms both`,
  [reduceMotion]: { animation: 'none' },
}));

const Photo = styled(Box)(({ theme }) => ({
  padding: '0.4vh',
  ...(isSolid(theme) && { borderRadius: '50%' }),
  border: `1px solid ${alpha(boardAccentOf(theme.app).gold, 0.45)}`,
}));

const clipped = { maxWidth: '100%', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } as const;

const NameText = styled(Typography)(({ theme }) => ({
  fontSize: '2.3vh',
  fontWeight: theme.app.typography.fontWeight.semibold,
  lineHeight: theme.app.typography.lineHeight.tight,
  color: theme.app.colors.textStrong,
  textAlign: 'center',
  ...clipped,
}));

const ClassText = styled(Typography)(({ theme }) => ({
  fontSize: '1.7vh',
  lineHeight: theme.app.typography.lineHeight.tight,
  color: theme.app.colors.textMuted,
  textAlign: 'center',
  ...clipped,
}));

const Fill = styled(Box)(({ theme }) => ({ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column', gap: theme.app.spacing[4] }));

const SkeletonGrid = styled(Grid)({ flex: 1 });

interface EveryoneBoardProps {
  students: StudentEntry[];
  /** The kind message to show now (it changes on a timer, see `useRotatingMessage`). */
  message: string;
  loading?: boolean;
  /** One trip down the list takes this long (the slide's own length), so a long roster is seen once, slowly. */
  cycleSeconds: number;
  emptyTitle: string;
  emptyDescription: string;
}

export function EveryoneBoard({ students, message, loading = false, cycleSeconds, emptyTitle, emptyDescription }: EveryoneBoardProps) {
  const square = usePhotosSquare();
  return (
    <Fill>
      {message && (
        <Banner role="status">
          <BannerIcon aria-hidden>
            <Sparkles size="4vh" />
          </BannerIcon>
          <Message key={message}>{message}</Message>
        </Banner>
      )}
      {loading ? (
        <SkeletonGrid>
          {Array.from({ length: 12 }, (_, i) => (
            <Skeleton key={i} height="14vh" />
          ))}
        </SkeletonGrid>
      ) : students.length === 0 ? (
        <EmptyState title={emptyTitle} description={emptyDescription} />
      ) : (
        <AutoScroll cycleSeconds={cycleSeconds}>
          <Grid>
            {students.map((s, i) => (
              <Cell key={`${s.className}:${s.name}:${i}`} $index={i}>
                <Photo>
                  <Avatar name={s.name} src={s.photoUrl} size={`${boardConfig.everyone.photoVh}vh`} square={square} />
                </Photo>
                <NameText>{s.name}</NameText>
                {s.className && <ClassText>{s.className}</ClassText>}
              </Cell>
            ))}
          </Grid>
        </AutoScroll>
      )}
    </Fill>
  );
}
