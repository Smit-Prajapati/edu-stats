import { boardConfig } from '@/config/boardConfig';
import { keyframes } from '@/styles/styled';

/*
 * The moving parts of the smartboard, all CSS animations (no timers, no re-renders). Anything that loops forever is
 * switched off for people who asked their system for less motion; entrances simply finish at once (the global rule in
 * the theme) and the timer bar shows full.
 */

export const reduceMotion = '@media (prefers-reduced-motion: reduce)';

/** A slide arriving and leaving (the cross-fade). */
export const slideEnter = keyframes`
  from { opacity: 0; filter: blur(1.4vh); transform: translateX(2.5vw) scale(0.985); }
  to { opacity: 1; filter: blur(0); transform: none; }
`;
export const slideExit = keyframes`
  from { opacity: 1; filter: blur(0); transform: none; }
  to { opacity: 0; filter: blur(1.4vh); transform: translateX(-2.5vw) scale(0.985); }
`;

/** The timer bar filling from the left. */
export const fillBar = keyframes`
  from { transform: scaleX(0); }
  to { transform: scaleX(1); }
`;

/** A podium block rising from the floor. */
export const rise = keyframes`
  from { transform: scaleY(0); }
  to { transform: scaleY(1); }
`;

/** A photo popping in with a small overshoot. */
export const pop = keyframes`
  0% { opacity: 0; transform: translateY(4vh) scale(0.2); }
  70% { opacity: 1; transform: translateY(0) scale(1.08); }
  100% { opacity: 1; transform: translateY(0) scale(1); }
`;

/** A list row sliding in from the right. */
export const slideInRight = keyframes`
  from { opacity: 0; transform: translateX(5vw); }
  to { opacity: 1; transform: none; }
`;

/** Something fading up into place (a message, a heading). */
export const fadeUp = keyframes`
  from { opacity: 0; transform: translateY(1.5vh); }
  to { opacity: 1; transform: none; }
`;

/** A slow glow around the winner. */
export const glowPulse = keyframes`
  0%, 100% { filter: brightness(1); }
  50% { filter: brightness(1.25); }
`;

/** The winner's crown bobbing. */
export const bob = keyframes`
  0%, 100% { transform: translateY(0) rotate(-4deg); }
  50% { transform: translateY(-0.8vh) rotate(4deg); }
`;

/** Background sparkles twinkling. */
export const twinkle = keyframes`
  0%, 100% { opacity: 0.1; transform: scale(0.6); }
  50% { opacity: 0.9; transform: scale(1.2); }
`;

/** The background glow drifting very slowly. */
export const drift = keyframes`
  from { background-position: 0% 0%; }
  to { background-position: 100% 100%; }
`;

/**
 * A long list moving up and back: rests at the top, moves to the bottom by `--scroll-distance`, rests, and (with
 * `alternate`) returns. The rest share is a constant.
 */
const rest = `${boardConfig.autoScroll.restShare * 100}%`;
const restEnd = `${100 - boardConfig.autoScroll.restShare * 100}%`;
export const sweep = keyframes`
  0%, ${rest} { transform: translateY(0); }
  ${restEnd}, 100% { transform: translateY(calc(var(--scroll-distance) * -1)); }
`;
