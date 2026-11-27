import Box from '@mui/material/Box';
import { useMemo } from 'react';
import { styled } from '@/styles/styled';
import { boardAccentOf } from '@/styles/themes';
import { isSolid } from './boardStyles';
import { splitRanked } from '@/utils/boardLayout';
import { EmptyState } from '../EmptyState/EmptyState';
import { Row } from '../Layout/Layout';
import { Skeleton } from '../Skeleton/Skeleton';
import { Text } from '../Text/Text';
import { Podium } from './Podium';
import { usePodiumPreview } from './PodiumPreview';
import { RankedList } from './RankedList';
import type { RankedEntry } from './types';

const Layout = styled(Box)(({ theme }) => ({
  flex: 1,
  minHeight: 0,
  display: 'grid',
  // One row that is exactly as tall as the slide: the podium is sized to it, so it must not grow with its content.
  gridTemplateRows: 'minmax(0, 1fr)',
  gridTemplateColumns: 'minmax(0, 1fr)',
  gap: theme.app.spacing[6],
  [theme.breakpoints.up('md')]: { gridTemplateColumns: 'minmax(0, 1.5fr) minmax(0, 1fr)' },
}));

/** When nobody is ranked 4th or lower, the podium has the whole width. */
const WideLayout = styled(Layout)(({ theme }) => ({
  [theme.breakpoints.up('md')]: { gridTemplateColumns: 'minmax(0, 1fr)' },
}));

const Side = styled(Box)(({ theme }) => ({
  minHeight: 0,
  minWidth: 0,
  display: 'flex',
  flexDirection: 'column',
  gap: theme.app.spacing[3],
  paddingLeft: theme.app.spacing[6],
  // A line that fades in from nothing to full gold in the middle and back out again.
  borderLeft: '1px solid',
  ...(isSolid(theme)
    ? { borderColor: theme.app.colors.border }
    : { borderImage: `linear-gradient(180deg, transparent, ${boardAccentOf(theme.app).gold} 50%, transparent) 1` }),
}));

const SideTitle = styled(Box)({ '& > *': { textTransform: 'uppercase', letterSpacing: '0.12em' } });

interface PodiumBoardProps {
  rows: RankedEntry[];
  showClass: boolean;
  loading?: boolean;
  emptyTitle: string;
  emptyDescription: string;
}

/**
 * The leaderboard slide: the top three on a podium (winner biggest, in the middle) and everyone ranked below them, up to
 * the board's limit, in a list on the right that scrolls by itself when it is long. Only the top of the ranking is ever
 * drawn: the server sends no more, and the layout cuts it again to the configured number of rows.
 */
export function PodiumBoard({ rows, showClass, loading = false, emptyTitle, emptyDescription }: PodiumBoardProps) {
  // The layout test replaces the top three places with made-up students; everyone ranked 4th or lower stays real.
  const preview = usePodiumPreview();
  const shown = useMemo(() => (preview ? [...preview, ...rows.filter((r) => r.rank > 3)] : rows), [preview, rows]);
  const { podium, rest } = useMemo(() => splitRanked(shown), [shown]);

  if (loading) {
    return (
      <Row gap={6} align="end">
        <Skeleton height="34vh" />
        <Skeleton height="46vh" />
        <Skeleton height="26vh" />
      </Row>
    );
  }
  if (podium.length === 0) return <EmptyState title={emptyTitle} description={emptyDescription} />;

  const Frame = rest.length > 0 ? Layout : WideLayout;
  return (
    <Frame>
      <Podium places={podium} showClass={showClass} />
      {rest.length > 0 && (
        <Side>
          <SideTitle>
            <Text variant="overline" tone="muted">
              Next in line
            </Text>
          </SideTitle>
          <RankedList rows={rest} showClass={showClass} emptyTitle={emptyTitle} emptyDescription={emptyDescription} />
        </Side>
      )}
    </Frame>
  );
}
