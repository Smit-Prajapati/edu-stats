/**
 * Smartboard settings (server side). Change a value here and the board follows; no logic depends on the numbers.
 * The screen's own look and timing numbers are in client/src/config/boardConfig.ts.
 */
export const boardConfig = {
  /**
   * The most students the "Everyone" slide may list. A school has a few hundred students at most; the cap only
   * protects the board from an unexpectedly huge answer. Students beyond it are simply not listed.
   */
  everyoneMax: 300,
} as const;

export const BOARD_EVERYONE_MAX = boardConfig.everyoneMax;
