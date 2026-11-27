import Box from '@mui/material/Box';
import MobileStepper from '@mui/material/MobileStepper';
import { ThemeProvider } from '@mui/material/styles';
import { Pause } from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react';
import { boardConfig } from '@/config/boardConfig';
import { alpha, styled, transient } from '@/styles/styled';
import { createMuiTheme } from '@/styles/muiTheme';
import { withPreset } from '@/styles/presets';
import { boardAccentOf, boardLightTheme, boardTheme, lightTheme } from '@/styles/themes';
import { useThemeStore, type BoardLook } from '@/store/themeStore';
import { Text } from '../Text/Text';
import { fillBar, reduceMotion, slideEnter, slideExit } from './boardMotion';
import { isSolid } from './boardStyles';

/*
 * The full-screen smartboard: its own dark "scoreboard" theme, a slowly moving glow and a few sparkles, a thin timer
 * bar that fills while a slide is up, and a real cross-fade between slides. Sizes follow the viewport height (vh) so
 * one layout fills a classroom TV and still reads on a laptop. Nothing here shows marks or a bottom ranking: it only
 * draws what the page hands it.
 */

/** The dark look is fixed; the light look follows the brand colour chosen in Settings (see `BoardStage`). */
const darkBoardMuiTheme = createMuiTheme(boardTheme);

const asMain = { component: 'main' } as object;

const Screen = styled(Box)(({ theme }) => ({
  position: 'relative',
  height: '100vh',
  display: 'flex',
  flexDirection: 'column',
  gap: theme.app.spacing[3],
  padding: `${theme.app.spacing[4]} ${theme.app.spacing[8]} ${theme.app.spacing[2]}`,
  overflow: 'hidden',
  touchAction: 'none',
  userSelect: 'none',
  color: theme.app.colors.textPrimary,
  backgroundColor: theme.app.colors.background,
  // The Obsidian checker background, kept faint (see the ::before layer). Daylight is plain, like the app.
  ...(theme.app.mode === 'dark' && { '&::before': {
    content: '""',
    position: 'absolute',
    inset: 0,
    pointerEvents: 'none',
    backgroundColor: '#0c0c0c',
    backgroundImage: 'linear-gradient(#0c0c0c 1.5px, transparent 1.5px), linear-gradient(to right, #0c0c0c 1.5px, #050505 1.5px)',
    backgroundSize: '30px 30px',
    opacity: 0.45,
  } }),
}));

/* ── Timer bar ───────────────────────────────────────────────────────────── */

const TimerTrack = styled(Box)(({ theme }) => ({
  position: 'absolute',
  top: 0,
  right: 0,
  left: 0,
  height: `${boardConfig.timerBar.heightVh}vh`,
  overflow: 'hidden',
  zIndex: 3,
  backgroundColor: alpha(theme.app.colors.textStrong, 0.08),
  ...(isSolid(theme) && { borderRadius: '999px' }),
}));

const TimerFill = styled(Box, { shouldForwardProp: transient })<{
  $seconds: number;
  $paused: boolean;
}>(({ theme, $seconds, $paused }) => ({
  height: '100%',
  transformOrigin: 'left center',
  ...(isSolid(theme) && { borderRadius: '999px' }),
  backgroundImage: `linear-gradient(90deg, ${boardAccentOf(theme.app).goldDim}, ${boardAccentOf(theme.app).gold})`,
  animation: `${fillBar} ${$seconds}s linear forwards`,
  animationPlayState: $paused ? 'paused' : 'running',
  [reduceMotion]: { animation: 'none' },
}));

/* ── Header: the title changes with the slide, the school stays ─────────── */

const Header = styled(Box)(({ theme }) => ({
  position: 'relative',
  zIndex: 1,
  display: 'flex',
  alignItems: 'flex-start',
  justifyContent: 'space-between',
  gap: theme.app.spacing[6],
  padding: `0 ${theme.app.spacing[8]}`,
}));

const Headings = styled(Box)({ display: 'grid', minWidth: 0, flex: 1 });

/** The title in white fading to gold, big enough to read from the back of the room. */
const SlideTitle = styled(Box)(({ theme }) => ({
  '& h1': {
    fontSize: 'clamp(1.6rem, 5vh, 3.25rem)',
    lineHeight: theme.app.typography.lineHeight.tight,
    letterSpacing: '0.01em',
    ...(isSolid(theme)
      ? { color: theme.app.colors.textStrong }
      : {
          backgroundImage: `linear-gradient(90deg, ${theme.app.colors.textStrong} 30%, ${boardAccentOf(theme.app).gold})`,
          WebkitBackgroundClip: 'text',
          backgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          color: 'transparent',
        }),
  },
}));

/** School and board: the same on every slide, so it never moves or fades. */
const Identity = styled(Box)({ minWidth: 0, textAlign: 'right' });

/* ── Footer: slide dots in the middle, big touch buttons at the right ───── */

/** A small panel above the bottom bar (the layout test). Taps inside it never pause or change the slide. */
const Tools = styled(Box)(({ theme }) => ({
  position: 'absolute',
  right: theme.app.spacing[8],
  bottom: '7vh',
  zIndex: 4,
  width: '28vh',
  minWidth: 220,
  padding: theme.app.spacing[4],
  ...(isSolid(theme) && { borderRadius: theme.app.radius.lg }),
  border: `1px solid ${alpha(boardAccentOf(theme.app).gold, 0.4)}`,
  backgroundColor: alpha(theme.app.colors.background, 0.92),
}));

const Footer = styled(Box)(({ theme }) => ({
  position: 'relative',
  zIndex: 1,
  display: 'grid',
  gridTemplateColumns: '1fr auto 1fr',
  alignItems: 'center',
  gap: theme.app.spacing[4],
}));

const Controls = styled(Box)(({ theme }) => ({
  gridColumn: 3,
  justifySelf: 'end',
  display: 'flex',
  alignItems: 'center',
  gap: theme.app.spacing[3],
  // Big, easy to hit with a finger on a touch board.
  '& button': {
    width: '4vh',
    height: '4vh',
    minWidth: 32,
    minHeight: 32,
    borderRadius: isSolid(theme) ? theme.app.radius.md : 0,
    border: `1px solid ${alpha(boardAccentOf(theme.app).gold, isSolid(theme) ? 0.35 : 0.22)}`,
    color: alpha(boardAccentOf(theme.app).gold, isSolid(theme) ? 0.9 : 0.7),
    opacity: 0.6,
    backgroundImage: 'none',
    backgroundColor: 'transparent',
    transition: `opacity ${theme.app.transitions.base}`,
    '&:hover, &:focus-visible': { opacity: 1 },
  },
  '& button svg': { width: '2vh', height: '2vh' },
}));

const Dots = styled(MobileStepper)(({ theme }) => ({
  gridColumn: 2,
  position: 'relative',
  zIndex: 1,
  justifyContent: 'center',
  padding: 0,
  background: 'transparent',
  boxShadow: 'none',
  border: 0,
  '& .MuiMobileStepper-dot': {
    // Daylight: round dots and a pill for the current slide. Obsidian: square dots and a bar. (`radius.full` is 50%,
    // which would make the long one an oval, so the pill uses a fixed large radius.)
    borderRadius: isSolid(theme) ? '999px' : 0,
    height: 8,
    width: 8,
    margin: '0 4px',
    backgroundColor: theme.app.colors.borderStrong,
    transition: `all ${theme.app.transitions.base}`,
  },
  '& .MuiMobileStepper-dotActive': {
    backgroundColor: theme.app.colors.primary,
    width: 24,
  },
}));

/* ── Cross-fade ──────────────────────────────────────────────────────────── */

/** Shown while the board is paused (a tap or the space bar). */
const PausedBadge = styled(Box)(({ theme }) => ({
  display: 'inline-flex',
  alignItems: 'center',
  gap: theme.app.spacing[2],
  padding: `${theme.app.spacing[1]} ${theme.app.spacing[3]}`,
  borderRadius: isSolid(theme) ? theme.app.radius.md : 0,
  border: `1px solid ${alpha(boardAccentOf(theme.app).gold, 0.6)}`,
  color: boardAccentOf(theme.app).gold,
  backgroundColor: alpha(boardAccentOf(theme.app).gold, 0.12),
  fontSize: '2vh',
  fontWeight: theme.app.typography.fontWeight.semibold,
}));

const Main = styled(Box)({
  position: 'relative',
  zIndex: 1,
  flex: 1,
  minHeight: 0,
});

const layerMotion = ($leaving: boolean): Record<string, string> => {
  const ms = boardConfig.motion.slideTransitionMs;
  return $leaving
    ? { pointerEvents: 'none', animation: `${slideExit} ${ms}ms cubic-bezier(0.4, 0, 1, 1) forwards` }
    : { animation: `${slideEnter} ${ms}ms cubic-bezier(0.2, 0, 0, 1) both` };
};

/** A slide: fills the main area; the one leaving sits exactly under the one arriving. */
const Layer = styled(Box, { shouldForwardProp: transient })<{ $leaving: boolean }>(({ $leaving }) => ({
  position: 'absolute',
  inset: 0,
  display: 'flex',
  flexDirection: 'column',
  ...layerMotion($leaving),
}));

/** A heading: the leaving and the arriving one share one grid cell, so the header keeps its height. */
const TitleLayer = styled(Box, { shouldForwardProp: transient })<{ $leaving: boolean }>(({ $leaving }) => ({
  gridArea: '1 / 1',
  minWidth: 0,
  ...layerMotion($leaving),
}));

interface Held {
  key: string;
  node: ReactNode;
}

/**
 * Cross-fades between slides. The slide that is leaving stays mounted (it keeps what it was showing, never an empty
 * state) and fades out while the new one fades in on top of it, in the same space, so nothing jumps. A slide is kept
 * under its own key, so it is not rebuilt (and does not replay its entrance) while it leaves.
 */
function CrossFade({ slideKey, children, as: LayerView = Layer }: { slideKey: string; children: ReactNode; as?: typeof Layer }) {
  const current = useRef<Held>({ key: slideKey, node: children });
  const [leaving, setLeaving] = useState<Held | null>(null);

  if (current.current.key !== slideKey) {
    // The slide changed: hand the previous one to the "leaving" layer in this same render (no frame without it).
    setLeaving(current.current);
    current.current = { key: slideKey, node: children };
  } else {
    current.current = { key: slideKey, node: children };
  }

  useEffect(() => {
    if (!leaving) return;
    const timer = window.setTimeout(() => setLeaving(null), boardConfig.motion.slideTransitionMs);
    return () => window.clearTimeout(timer);
  }, [leaving]);

  const layers: { key: string; node: ReactNode; leaving: boolean }[] = [
    ...(leaving && leaving.key !== slideKey ? [{ ...leaving, leaving: true }] : []),
    { key: slideKey, node: children, leaving: false },
  ];
  return (
    <>
      {layers.map((layer) => (
        <LayerView key={layer.key} $leaving={layer.leaving} aria-hidden={layer.leaving || undefined}>
          {layer.node}
        </LayerView>
      ))}
    </>
  );
}

/* ── Stage ───────────────────────────────────────────────────────────────── */

interface BoardStageProps {
  /** Obsidian, the dark scoreboard (default), or Daylight, the app's own light look. */
  look?: BoardLook;
  /** The school's name, top right on every slide (it does not change with the slide). */
  schoolName: string;
  /** The board's own name ("Class 6 board"). */
  boardName: string;
  /** This slide's title and what it covers, top left. Only this part changes (blurs) between slides. */
  title: string;
  subtitle: string;
  /** Refresh, full screen, sign out: large buttons at the bottom right. */
  controls?: ReactNode;
  /** Number of slides and which one is showing (the dots at the bottom). */
  steps: number;
  activeStep: number;
  /** Changes when the slide changes, so the new one fades in and the timer bar starts again. */
  slideKey: string;
  /** How long this slide stays, in seconds: the timer bar fills over exactly this time. */
  slideSeconds: number;
  /** Paused by a tap: the timer bar stops where it is. */
  paused?: boolean;
  /** An optional panel above the bottom bar, at the left (the layout test). */
  tools?: ReactNode;
  /** Swipe left / right arrow, swipe right / left arrow, tap / space. */
  onNext?: () => void;
  onPrevious?: () => void;
  onTogglePause?: () => void;
  children: ReactNode;
}

export function BoardStage({
  look = 'dark',
  schoolName,
  boardName,
  title,
  subtitle,
  controls,
  steps,
  activeStep,
  slideKey,
  slideSeconds,
  paused = false,
  tools,
  onNext,
  onPrevious,
  onTogglePause,
  children,
}: BoardStageProps) {
  const preset = useThemeStore((st) => st.preset);
  const muiTheme = useMemo(
    () => (look === 'light' ? createMuiTheme(boardLightTheme(withPreset(lightTheme, preset))) : darkBoardMuiTheme),
    [look, preset],
  );
  const start = useRef<{ x: number; y: number } | null>(null);
  const { swipeMinPx, tapMaxPx } = boardConfig.gesture;

  // Ignore buttons, and anything that is not inside the screen itself (a dialog opens in a portal but bubbles here).
  const isControl = (e: ReactPointerEvent) =>
    !(e.target instanceof Element) || !e.currentTarget.contains(e.target) || Boolean(e.target.closest('button, a, input'));
  const onPointerDown = (e: ReactPointerEvent) => {
    start.current = isControl(e) ? null : { x: e.clientX, y: e.clientY };
  };
  const onPointerUp = (e: ReactPointerEvent) => {
    const from = start.current;
    start.current = null;
    if (!from) return;
    const dx = e.clientX - from.x;
    const dy = e.clientY - from.y;
    if (Math.abs(dx) >= swipeMinPx && Math.abs(dx) > Math.abs(dy) * 1.5) {
      // Swipe left = the next slide, swipe right = the one before.
      if (dx < 0) onNext?.();
      else onPrevious?.();
    } else if (Math.hypot(dx, dy) <= tapMaxPx) {
      onTogglePause?.();
    }
  };

  // Keys for a TV remote or keyboard.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') onNext?.();
      else if (e.key === 'ArrowLeft') onPrevious?.();
      else if (e.key === ' ' && !(e.target instanceof HTMLButtonElement)) {
        e.preventDefault();
        onTogglePause?.();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onNext, onPrevious, onTogglePause]);

  return (
    <ThemeProvider theme={muiTheme}>
        <Screen onPointerDown={onPointerDown} onPointerUp={onPointerUp} onPointerCancel={() => (start.current = null)}>
          {steps > 1 && (
            <TimerTrack aria-hidden>
              <TimerFill key={`${slideKey}:${slideSeconds}`} $seconds={slideSeconds} $paused={paused} />
            </TimerTrack>
          )}
          <Header>
            <Headings>
              <CrossFade slideKey={slideKey} as={TitleLayer}>
                <SlideTitle>
                  <Text variant="title">{title}</Text>
                  <Text variant="body" tone="muted">
                    {subtitle}
                  </Text>
                </SlideTitle>
              </CrossFade>
            </Headings>
            <Identity>
              <Text variant="subheading" truncate>
                {schoolName}
              </Text>
              <Text variant="small" tone="muted" truncate>
                {boardName}
              </Text>
            </Identity>
          </Header>
          <Main {...asMain}>
            <CrossFade slideKey={slideKey}>{children}</CrossFade>
          </Main>
          {tools && <Tools onPointerDown={(e) => e.stopPropagation()}>{tools}</Tools>}
          <Footer>
            {steps > 1 && (
              <Dots
                variant="dots"
                position="static"
                steps={steps}
                activeStep={activeStep}
                backButton={null}
                nextButton={null}
                aria-hidden
              />
            )}
            <Controls>
              {paused && (
                <PausedBadge role="status">
                  <Pause size="2vh" /> Paused
                </PausedBadge>
              )}
              {controls}
            </Controls>
          </Footer>
        </Screen>
    </ThemeProvider>
  );
}
