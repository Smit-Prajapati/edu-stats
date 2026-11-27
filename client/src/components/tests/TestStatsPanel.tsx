import Box from '@mui/material/Box';
import Paper from '@mui/material/Paper';
import { Badge, Columns, ProgressBar, Row, Stack, Text } from '@/components/common';
import { styled, transient } from '@/styles/styled';
import type { TestDetail } from '@/types/domain';

const Tile = styled(Paper, { shouldForwardProp: transient })<{ $variant: number }>(({ theme, $variant }) => {
  const color = theme.app.variants[$variant % theme.app.variants.length]!;
  return {
    padding: theme.spacing(4),
    backgroundColor: color.bg,
    color: color.ink,
    borderRadius: theme.app.radius.lg,
    boxShadow: 'none',
  };
});

const BandLabel = styled(Box)({ width: '5.5rem', flexShrink: 0 });
const BandTrack = styled(Box)({ flex: 1, minWidth: 0 });
const BandCount = styled(Box)({ width: '2.5rem', flexShrink: 0, textAlign: 'right' });

const fmt = (n: number | null) => (n === null ? '–' : String(n));

interface StatProps {
  variant: number;
  value: string;
  label: string;
}

function Stat({ variant, value, label }: StatProps) {
  return (
    <Tile $variant={variant}>
      <Stack gap={1}>
        <Text variant="heading" tone="inherit" weight="bold">
          {value}
        </Text>
        <Text variant="caption" tone="inherit" weight="medium">
          {label}
        </Text>
      </Stack>
    </Tile>
  );
}

/** Class statistics for the marks entered so far (a live preview until the results are published). */
export function TestStatsPanel({ detail }: { detail: TestDetail }) {
  const { stats, students, test } = detail;
  const peak = Math.max(1, ...stats.distribution.map((d) => d.count));
  const entered = `${students.length - stats.pending}/${students.length}`;
  const enteredLabel = `Entered${stats.absent ? ` · ${stats.absent} absent` : ''}${stats.notEvaluated ? ` · ${stats.notEvaluated} not evaluated` : ''}`;

  return (
    <Stack gap={4}>
      <Columns xs={2} lg={4} gap={3}>
        <Stat variant={0} value={fmt(stats.average)} label={`Average${stats.averagePercentage === null ? '' : ` (${stats.averagePercentage}%)`}`} />
        <Stat variant={1} value={fmt(stats.highest)} label="Highest" />
        <Stat variant={2} value={fmt(stats.lowest)} label="Lowest" />
        <Stat variant={3} value={entered} label={enteredLabel} />
      </Columns>
      <Stack gap={2}>
        <Text variant="overline" tone="muted" component="h3">
          {`Score distribution out of ${test.maxMarks}`}
        </Text>
        {stats.distribution.map((band) => (
          <Row key={band.label}>
            <BandLabel>
              <Text variant="small" tone="secondary">
                {band.label}
              </Text>
            </BandLabel>
            <BandTrack>
              <ProgressBar value={(band.count / peak) * 100} label={`${band.label}: ${band.count} students`} />
            </BandTrack>
            <BandCount>
              <Badge>{band.count}</Badge>
            </BandCount>
          </Row>
        ))}
      </Stack>
    </Stack>
  );
}
