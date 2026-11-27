import { useCallback, useEffect, useRef, useState } from 'react';
import { nextSlideIndex } from '@/utils/board';

/**
 * The index of the slide to show. Each slide stays for its own number of seconds (`durations[index]`), then the next
 * one shows, wrapping around. A change in a duration (the roster grew) restarts the current slide's timer.
 * `next` / `previous` jump straight to a slide (a swipe); `togglePause` freezes the time left on the current slide and
 * carries on from there when resumed.
 */
export function useSlideRotation(durations: readonly number[]) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const count = durations.length;
  // The slide list can shrink (the principal removes a class): never point past its end.
  const current = count === 0 ? 0 : index % count;
  const seconds = durations[current] ?? 0;
  const remainingMs = useRef(seconds * 1000);

  // A new slide (or a new length for it) starts with its full time. Declared first so it runs before the timer below.
  useEffect(() => {
    remainingMs.current = seconds * 1000;
  }, [current, seconds]);

  useEffect(() => {
    if (paused || count <= 1 || seconds <= 0) return;
    const startedAt = Date.now();
    const timer = window.setTimeout(() => setIndex(nextSlideIndex(current, count)), remainingMs.current);
    return () => {
      window.clearTimeout(timer);
      remainingMs.current = Math.max(0, remainingMs.current - (Date.now() - startedAt));
    };
  }, [count, current, seconds, paused]);

  const next = useCallback(() => setIndex((i) => (count === 0 ? 0 : (i + 1) % count)), [count]);
  const previous = useCallback(() => setIndex((i) => (count === 0 ? 0 : (i - 1 + count) % count)), [count]);
  const togglePause = useCallback(() => setPaused((p) => !p), []);

  return { index: current, paused, next, previous, togglePause };
}
