import Box from '@mui/material/Box';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import Typography from '@mui/material/Typography';
import { boardConfig } from '@/config/boardConfig';
import { mediaConfig } from '@/config/mediaConfig';
import { styled, transient } from '@/styles/styled';
import { boardAccentOf, type AppTheme } from '@/styles/themes';
import { boardRow, usePhotosSquare } from './boardStyles';
import { Avatar } from '../Avatar/Avatar';
import { EmptyState } from '../EmptyState/EmptyState';
import { Stack } from '../Layout/Layout';
import { Skeleton } from '../Skeleton/Skeleton';
import { AutoScroll } from './AutoScroll';
import { reduceMotion, slideInRight } from './boardMotion';
import type { RankedEntry } from './types';

const Rows = styled(List)({
  display: 'flex',
  flexDirection: 'column',
  gap: `${boardConfig.list.gapVh}vh`,
  padding: 0,
});

const medal = (theme: { app: AppTheme }, rank: number) => (rank >= 1 && rank <= 3 ? boardAccentOf(theme.app).medals[rank as 1 | 2 | 3] : null);

const Row = styled(ListItem, { shouldForwardProp: transient })<{ $rank: number; $index: number }>(({ theme, $rank, $index }) => {
  const color = medal(theme, $rank);
  return {
    flexShrink: 0,
    height: `${boardConfig.list.rowVh}vh`,
    display: 'grid',
    gridTemplateColumns: 'auto auto minmax(0, 1fr) auto',
    alignItems: 'center',
    gap: theme.app.spacing[4],
    padding: `0 ${theme.app.spacing[5]}`,
    ...boardRow(theme, color ? 1.4 : 0.8),
    color: theme.app.colors.textStrong,
    animation: `${slideInRight} 550ms cubic-bezier(0.2, 0, 0, 1) ${$index * boardConfig.motion.rowStaggerMs + 250}ms both`,
    [reduceMotion]: { animation: 'none' },
  };
});

/** The rank number in gold shades for the first three places. */
const RankDisc = styled(Box, { shouldForwardProp: transient })<{ $rank: number }>(({ theme, $rank }) => {
  const color = medal(theme, $rank);
  return {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: '5.6vh',
    height: '5.6vh',
    fontWeight: theme.app.typography.fontWeight.bold,
    fontSize: '2.8vh',
    color: color ?? theme.app.colors.textMuted,
  };
});

const NameText = styled(Typography)(({ theme }) => ({
  fontSize: '3vh',
  fontWeight: theme.app.typography.fontWeight.semibold,
  lineHeight: theme.app.typography.lineHeight.tight,
  color: theme.app.colors.textStrong,
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap',
}));

const ClassText = styled(Typography)(({ theme }) => ({
  fontSize: '1.9vh',
  lineHeight: theme.app.typography.lineHeight.tight,
  color: theme.app.colors.textMuted,
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap',
}));

const Points = styled(Typography)(({ theme }) => ({
  fontSize: '3.2vh',
  fontWeight: theme.app.typography.fontWeight.bold,
  color: boardAccentOf(theme.app).gold,
  fontVariantNumeric: 'tabular-nums',
  whiteSpace: 'nowrap',
}));

const Unit = styled('span')(({ theme }) => ({
  marginLeft: theme.app.spacing[1],
  fontSize: '0.5em',
  fontWeight: theme.app.typography.fontWeight.semibold,
  color: theme.app.colors.textMuted,
}));

const asSpan = { component: 'span' } as object;

interface RankedListProps {
  rows: RankedEntry[];
  /** Show the class under each name (leave off when the whole slide is one class). */
  showClass: boolean;
  loading?: boolean;
  emptyTitle: string;
  emptyDescription: string;
}

/**
 * Ranked students as a game scoreboard: a glowing row each, gold / silver / bronze for the first three places, ties
 * sharing a rank. A list taller than the space it has scrolls slowly by itself. Never a bottom ranking: the server
 * only sends the top of it.
 */
export function RankedList({ rows, showClass, loading = false, emptyTitle, emptyDescription }: RankedListProps) {
  const square = usePhotosSquare();
  if (loading) {
    return (
      <Stack gap={3}>
        {[0, 1, 2, 3, 4].map((i) => (
          <Skeleton key={i} height="8vh" />
        ))}
      </Stack>
    );
  }
  if (rows.length === 0) return <EmptyState title={emptyTitle} description={emptyDescription} />;

  return (
    <AutoScroll>
      <Rows>
        {rows.map((r, i) => (
          <Row key={`${r.rank}:${r.name}:${r.className}`} $rank={r.rank} $index={i}>
            <RankDisc $rank={r.rank}>{r.rank}</RankDisc>
            <Avatar name={r.name} src={r.photoUrl} size={mediaConfig.avatarSizes.board} square={square} />
            <Box>
              <NameText>{r.name}</NameText>
              {showClass && r.className && <ClassText>{r.className}</ClassText>}
            </Box>
            <Points>
              {r.points}
              <Unit {...asSpan}>pts</Unit>
            </Points>
          </Row>
        ))}
      </Rows>
    </AutoScroll>
  );
}
