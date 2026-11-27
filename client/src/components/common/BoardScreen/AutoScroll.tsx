import Box from '@mui/material/Box';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { styled, transient } from '@/styles/styled';
import { scrollCycleSeconds } from '@/utils/boardLayout';
import { reduceMotion, sweep } from './boardMotion';

const Viewport = styled(Box)(({ theme }) => ({
  flex: 1,
  minHeight: 0,
  overflow: 'hidden',
  // Room for the cards' shadows: the padding is given back with an equal negative margin, so nothing moves.
  margin: '-1.2vh',
  padding: '1.2vh',
  // People who asked for less motion scroll the list by hand instead of watching it move.
  [reduceMotion]: { overflowY: 'auto', scrollbarWidth: 'thin', scrollbarColor: `${theme.app.colors.borderStrong} transparent` },
}));

const Track = styled(Box, { shouldForwardProp: transient })<{ $distance: number; $cycleSeconds: number }>(
  ({ theme, $distance, $cycleSeconds }) => ({
    ...($distance > 0 && {
      '--scroll-distance': `${$distance}px`,
      animation: `${sweep} ${$cycleSeconds}s ease-in-out infinite alternate`,
      willChange: 'transform',
      [reduceMotion]: { animation: 'none' },
    }),
    paddingBottom: theme.app.spacing[1],
  }),
);

interface AutoScrollProps {
  children: ReactNode;
  /**
   * When set, one trip down takes exactly this long (the slide's own length, so the list reaches the bottom as the
   * slide ends). Left out, the speed is `autoScroll.pixelsPerSecond` from the board config.
   */
  cycleSeconds?: number;
}

/**
 * Shows a list in the space it has. When it is taller than that space it moves slowly up and back by itself, resting
 * at both ends; when it fits it does not move at all. The list is measured, so it adapts to any screen.
 */
export function AutoScroll({ children, cycleSeconds }: AutoScrollProps) {
  const viewport = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const [distance, setDistance] = useState(0);

  useEffect(() => {
    const view = viewport.current;
    const content = track.current;
    if (!view || !content) return;
    const measure = () => setDistance(Math.max(0, Math.ceil(content.scrollHeight - view.clientHeight)));
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(view);
    observer.observe(content);
    return () => observer.disconnect();
  }, []);

  return (
    <Viewport ref={viewport}>
      <Track ref={track} $distance={distance} $cycleSeconds={cycleSeconds ?? scrollCycleSeconds(distance)}>
        {children}
      </Track>
    </Viewport>
  );
}
