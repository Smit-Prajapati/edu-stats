import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import { boardConfig } from '@/config/boardConfig';
import { styled, transient } from '@/styles/styled';
import { boardAccentOf } from '@/styles/themes';
import { Avatar } from '../Avatar/Avatar';
import { EmptyState } from '../EmptyState/EmptyState';
import { Skeleton } from '../Skeleton/Skeleton';
import { AutoScroll } from './AutoScroll';
import { pop, reduceMotion } from './boardMotion';
import { boardRow, usePhotosSquare } from './boardStyles';

/** One card: a student, who they are and what they earned. Points and titles only: never marks. */
export interface PersonCard {
  key: string;
  name: string;
  photoUrl?: string | null;
  /** Under the name, usually the class. */
  subtitle?: string;
  /** Place number shown in the corner (gold, silver, bronze for the first three). */
  rank?: number;
  /** The highlighted line in the theme's accent colour: points, or the achievement's title. */
  value?: string;
  /** A short line under it. */
  note?: string;
}

const Cards = styled(Box)(({ theme }) => ({
  display: 'grid',
  gridTemplateColumns: `repeat(auto-fill, minmax(${boardConfig.cards.minWidthVh}vh, 1fr))`,
  gap: theme.app.spacing[4],
  alignContent: 'start',
  padding: `${theme.app.spacing[1]} 0`,
}));

const SkeletonCards = styled(Cards)({ flex: 1 });

const Card = styled(Box, { shouldForwardProp: transient })<{ $index: number; $top: boolean }>(({ theme, $index, $top }) => ({
  position: 'relative',
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  gap: theme.app.spacing[1],
  minWidth: 0,
  padding: `${theme.app.spacing[5]} ${theme.app.spacing[3]} ${theme.app.spacing[4]}`,
  textAlign: 'center',
  ...boardRow(theme, $top ? 1.4 : 0.9),
  animation: `${pop} 550ms cubic-bezier(0.2, 0, 0, 1) ${Math.min($index, 12) * boardConfig.motion.rowStaggerMs + 200}ms both`,
  [reduceMotion]: { animation: 'none' },
}));

const Rank = styled(Typography, { shouldForwardProp: transient })<{ $color: string }>(({ theme, $color }) => ({
  position: 'absolute',
  top: theme.app.spacing[2],
  left: theme.app.spacing[3],
  fontSize: '2.6vh',
  fontWeight: theme.app.typography.fontWeight.bold,
  lineHeight: 1,
  color: $color,
}));

const clipped = { maxWidth: '100%', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } as const;

const Name = styled(Typography)(({ theme }) => ({
  marginTop: theme.app.spacing[2],
  fontSize: '2.6vh',
  fontWeight: theme.app.typography.fontWeight.bold,
  lineHeight: theme.app.typography.lineHeight.tight,
  color: theme.app.colors.textStrong,
  ...clipped,
}));

const Sub = styled(Typography)(({ theme }) => ({
  fontSize: '1.9vh',
  lineHeight: theme.app.typography.lineHeight.tight,
  color: theme.app.colors.textMuted,
  ...clipped,
}));

const Value = styled(Typography)(({ theme }) => ({
  marginTop: theme.app.spacing[1],
  fontSize: '2.8vh',
  fontWeight: theme.app.typography.fontWeight.bold,
  lineHeight: theme.app.typography.lineHeight.tight,
  color: boardAccentOf(theme.app).gold,
  ...clipped,
}));

const Note = styled(Typography)(({ theme }) => ({
  fontSize: '1.9vh',
  lineHeight: theme.app.typography.lineHeight.tight,
  color: theme.app.colors.textSecondary,
  display: '-webkit-box',
  WebkitLineClamp: 2,
  WebkitBoxOrient: 'vertical',
  overflow: 'hidden',
}));

interface PersonCardsProps {
  items: PersonCard[];
  loading?: boolean;
  emptyTitle: string;
  emptyDescription: string;
}

/**
 * Students as cards in a grid (most improved, new achievements): a big photo, the name, the class and what they earned.
 * Each theme draws the card its own way (a faded panel in Obsidian, a raised card in Daylight). A grid taller than the
 * space it has scrolls slowly by itself.
 */
export function PersonCards({ items, loading = false, emptyTitle, emptyDescription }: PersonCardsProps) {
  const square = usePhotosSquare();
  if (loading) {
    return (
      <SkeletonCards>
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} height="100%" />
        ))}
      </SkeletonCards>
    );
  }
  if (items.length === 0) return <EmptyState title={emptyTitle} description={emptyDescription} />;

  return (
    <AutoScroll>
      <Cards>
        {items.map((c, i) => (
          <Card key={c.key} $index={i} $top={c.rank !== undefined && c.rank <= 3}>
            {c.rank !== undefined && <PlaceNumber rank={c.rank} />}
            <Avatar name={c.name} src={c.photoUrl} size={`${boardConfig.cards.photoVh}vh`} square={square} />
            <Name>{c.name}</Name>
            {c.subtitle && <Sub>{c.subtitle}</Sub>}
            {c.value && <Value>{c.value}</Value>}
            {c.note && <Note>{c.note}</Note>}
          </Card>
        ))}
      </Cards>
    </AutoScroll>
  );
}

/** The rank in gold, silver or bronze for the first three places, grey after that. */
function PlaceNumber({ rank }: { rank: number }) {
  return (
    <Rank
      $color="inherit"
      sx={(theme) => ({
        color: rank >= 1 && rank <= 3 ? boardAccentOf(theme.app).medals[rank as 1 | 2 | 3] : theme.app.colors.textMuted,
      })}
    >
      {rank}
    </Rank>
  );
}
