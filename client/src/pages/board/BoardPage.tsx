import { useIsFetching, useQueryClient } from '@tanstack/react-query';
import { LogOut, Maximize, Minimize, RefreshCw } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { BoardLookMenu } from '@/components/board/BoardLookMenu';
import { BoardSlideView } from '@/components/board/BoardSlides';
import { BoardSlideFrame, BoardStage, Button, ConfirmModal, EmptyState, IconButton, Skeleton, Stack } from '@/components/common';
import { useLogout } from '@/hooks/useLogout';
import { useSlideRotation } from '@/hooks/useSlideRotation';
import { boardKeys } from '@/services/board/boardApi';
import { useThemeStore } from '@/store/themeStore';
import { buildSlides, slideDurations } from '@/utils/board';
import { useBoardConfig, useBoardStudents, useBoardSubjects } from './useBoardData';

/** Used until the board's own setting has loaded. */
const DEFAULT_SLIDE_SECONDS = 15;

/** Fullscreen toggle. The browser may refuse (no user gesture, unsupported): then nothing happens. */
function useFullscreen() {
  const [active, setActive] = useState(() => Boolean(document.fullscreenElement));
  useEffect(() => {
    const sync = () => setActive(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', sync);
    return () => document.removeEventListener('fullscreenchange', sync);
  }, []);
  const toggle = () => {
    const request = document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();
    request.catch(() => undefined);
  };
  return { active, toggle };
}

/**
 * The classroom smartboard: full screen, large type, slides that rotate on their own. A board only ever sees the
 * top of the leaderboard, improvements and achievements of its own classes: no marks, no bottom ranking.
 */
export default function BoardPage() {
  const config = useBoardConfig();
  const logout = useLogout();
  const look = useThemeStore((st) => st.boardLook);
  const fullscreen = useFullscreen();
  const [confirmingSignOut, setConfirmingSignOut] = useState(false);

  // How many students the board has decides whether the "Everyone" slide exists and how long it stays (a long roster
  // scrolls once, slowly). It is the one query the page reads for a slide that is not on screen yet.
  const students = useBoardStudents();
  const studentCount = students.data?.length ?? 0;
  const hasStudents = students.data ? studentCount > 0 : true;

  // One slide per subject that has points; until the list arrives there are simply none.
  const subjects = useBoardSubjects();
  const subjectList = subjects.data;

  const baseSeconds = config.data?.slideSeconds ?? DEFAULT_SLIDE_SECONDS;
  const slides = useMemo(() => (config.data ? buildSlides(config.data, hasStudents, subjectList) : []), [config.data, hasStudents, subjectList]);
  const durations = useMemo(() => slideDurations(slides, baseSeconds, studentCount), [slides, baseSeconds, studentCount]);
  const rotation = useSlideRotation(durations);
  const { index } = rotation;
  const slide = slides[index];
  const seconds = durations[index] ?? baseSeconds;

  // Refresh re-reads the board setup and the slide on screen (e.g. right after a test was published).
  const queryClient = useQueryClient();
  const refreshing = useIsFetching({ queryKey: boardKeys.all }) > 0;
  const refresh = () => void queryClient.invalidateQueries({ queryKey: boardKeys.all });

  const controls = (
    <>
      <BoardLookMenu />
      <IconButton aria-label="Refresh" title="Refresh" onClick={refresh} disabled={refreshing}>
        <RefreshCw  />
      </IconButton>
      <IconButton aria-label={fullscreen.active ? 'Leave full screen' : 'Full screen'} title="Full screen" onClick={fullscreen.toggle}>
        {fullscreen.active ? <Minimize  /> : <Maximize  />}
      </IconButton>
      <IconButton aria-label="Sign out" title="Sign out" onClick={() => setConfirmingSignOut(true)}>
        <LogOut  />
      </IconButton>
      <ConfirmModal
        open={confirmingSignOut}
        title="Sign out?"
        message="Are you sure you want to sign out? This screen will stop showing the leaderboard until someone signs in again."
        confirmLabel="Sign out"
        loading={logout.isPending}
        onConfirm={() => logout.mutate()}
        onClose={() => setConfirmingSignOut(false)}
      />
    </>
  );

  // Each state of the screen (loading, offline, empty, a slide) is its own key, so changes fade.
  const slideKey = config.isLoading ? 'loading' : !config.data ? 'offline' : (slide?.key ?? 'empty');

  let body;
  if (config.isLoading) {
    body = (
      <BoardSlideFrame>
        <Stack gap={3}>
          <Skeleton height="6vh" />
          <Skeleton height="6vh" />
          <Skeleton height="6vh" />
        </Stack>
      </BoardSlideFrame>
    );
  } else if (!config.data) {
    // The board retries on its own every few seconds; this is only what it shows meanwhile.
    body = (
      <BoardSlideFrame>
        <EmptyState
          title="Waiting for the connection"
          description="This screen tries again by itself."
          action={
            <Button size="sm" variant="secondary" onClick={() => void config.refetch()}>
              Try now
            </Button>
          }
        />
      </BoardSlideFrame>
    );
  } else if (!slide) {
    body = (
      <BoardSlideFrame>
        <EmptyState
          title="No classes on this board"
          description="Ask the principal to add classes, or to choose which classes this smartboard shows."
        />
      </BoardSlideFrame>
    );
  } else {
    body = <BoardSlideView slide={slide} seconds={seconds} />;
  }
  const heading = config.isLoading
    ? { title: 'Loading', subtitle: '' }
    : !config.data
      ? { title: 'Reconnecting…', subtitle: '' }
      : slide
        ? { title: slide.title, subtitle: slide.subtitle }
        : { title: 'Nothing to show yet', subtitle: config.data.name };

  return (
    <BoardStage
      look={look}
      title={heading.title}
      subtitle={heading.subtitle}
      schoolName={config.data?.schoolName ?? ''}
      boardName={config.data?.name ?? ''}
      controls={controls}
      steps={slides.length}
      activeStep={index}
      slideKey={slideKey}
      slideSeconds={seconds}
      paused={rotation.paused}
      onNext={rotation.next}
      onPrevious={rotation.previous}
      onTogglePause={rotation.togglePause}
    >
      {body}
    </BoardStage>
  );
}
