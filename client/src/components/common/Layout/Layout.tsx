import Box from '@mui/material/Box';
import MuiStack from '@mui/material/Stack';
import type { ElementType, ReactNode } from 'react';
import { styled, transient } from '@/styles/styled';

type Gap = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 8 | 10 | 12 | 16;
type Align = 'start' | 'center' | 'end' | 'stretch';
type Justify = 'start' | 'center' | 'end' | 'between';

interface StackProps {
  /** Space between children, as a key of the spacing scale (1 = 0.25rem ... 16 = 4rem). */
  gap?: Gap;
  align?: Align;
  justify?: Justify;
  wrap?: boolean;
  /** Stretches to the width of the parent and lets children shrink (needed for truncating text). */
  grow?: boolean;
  component?: ElementType;
  children?: ReactNode;
}

const ALIGN = { start: 'flex-start', center: 'center', end: 'flex-end', stretch: 'stretch' } as const;
const JUSTIFY = { start: 'flex-start', center: 'center', end: 'flex-end', between: 'space-between' } as const;

const Flex = styled(MuiStack, { shouldForwardProp: transient })<{
  $align?: Align;
  $justify?: Justify;
  $wrap?: boolean;
  $grow?: boolean;
}>(({ $align, $justify, $wrap, $grow }) => ({
  ...($align && { alignItems: ALIGN[$align] }),
  ...($justify && { justifyContent: JUSTIFY[$justify] }),
  ...($wrap && { flexWrap: 'wrap' as const }),
  ...($grow && { flex: 1, minWidth: 0 }),
}));

function build(direction: 'row' | 'column', defaults: { gap: Gap; align?: Align }) {
  return function FlexLayout({ gap = defaults.gap, align = defaults.align, justify, wrap, grow, component, children }: StackProps) {
    const extra = (component ? { component } : {}) as object;
    return (
      <Flex direction={direction} spacing={gap} useFlexGap $align={align} $justify={justify} $wrap={wrap} $grow={grow} {...extra}>
        {children}
      </Flex>
    );
  };
}

/** Vertical layout. The only way pages space things out: no margins, no inline styles. */
export const Stack = build('column', { gap: 4 });
/** Horizontal layout, vertically centred by default. */
export const Row = build('row', { gap: 3, align: 'center' });

interface ColumnsProps {
  /** Number of equal columns at each screen size (mobile first). */
  xs?: number;
  sm?: number;
  md?: number;
  lg?: number;
  gap?: Gap;
  children?: ReactNode;
}

const Grid = styled(Box, { shouldForwardProp: transient })<{
  $xs: number;
  $sm?: number;
  $md?: number;
  $lg?: number;
  $gap: Gap;
}>(({ theme, $xs, $sm, $md, $lg, $gap }) => {
  const cols = (n: number) => ({ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` });
  return {
    display: 'grid',
    gap: theme.spacing($gap),
    ...cols($xs),
    ...($sm && { [theme.breakpoints.up('sm')]: cols($sm) }),
    ...($md && { [theme.breakpoints.up('md')]: cols($md) }),
    ...($lg && { [theme.breakpoints.up('lg')]: cols($lg) }),
  };
});

/** Responsive equal-width grid, e.g. stat cards: `<Columns xs={2} lg={4}>`. */
export function Columns({ xs = 1, sm, md, lg, gap = 4, children }: ColumnsProps) {
  return (
    <Grid $xs={xs} $sm={sm} $md={md} $lg={lg} $gap={gap}>
      {children}
    </Grid>
  );
}
