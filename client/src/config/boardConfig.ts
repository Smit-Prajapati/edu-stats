/**
 * Smartboard screen settings (browser side). Change a value here and the board follows; no logic depends on the
 * numbers. Sizes written as "vh" follow the height of the screen, so one layout fills a classroom TV and a laptop.
 * The server's own limits are in server/src/config/boardConfig.ts.
 *
 * Rule that must not change: a board never shows a bottom ranking or marks (ai/business-rules.md). `rankedRows`
 * is therefore the top of the ranking only; the "Everyone" slide is the neutral way to include every student.
 */
export const boardConfig = {
  /** Ranked slides: how many ranked rows are shown at most (the podium takes the first `podiumPlaces`, the list the rest). */
  rankedRows: 10,
  /** Students on the podium. The layout (centre, left, right) is built for three. */
  podiumPlaces: 3,

  /**
   * Podium sizes by place, in vh. The winner is the biggest and stands on the tallest block; the next places are a
   * little smaller each.
   */
  podium: {
    photo: { 1: 27, 2: 22, 3: 19 },
    block: { 1: 17, 2: 12, 3: 8 },
    /**
     * When several students share a place their names and points shrink a little (by how many share it: 1, 2, 3, 4 or
     * more). The photos are sized to fit the space, wrapping into rows (see `podiumLayout`).
     */
    crowdScale: { 1: 1, 2: 0.8, 3: 0.64, 4: 0.5 },
    /**
     * The most students that may share a place before it ends the podium. More than this on 1st place and only 1st is
     * drawn; more than this on 2nd and only 1st and 2nd are drawn. The students of the places left out are in the list.
     */
    maxSharing: { 1: 3, 2: 2, 3: 3 },
    /** Most rows a crowded place may wrap into, and the smallest photo (vh) it may shrink to. */
    maxRows: 4,
    minPhotoVh: 5,
    /** Space between two places, between two students of one place (vh). */
    gapVh: 2.4,
    cellGapVh: 1.2,
  },

  /** Ranked list rows (beside the podium and on the "Most improved" slide), in vh. */
  list: { rowVh: 12.5, gapVh: 1.4 },

  /** How the screen rotates and moves. Times are in milliseconds unless the name says seconds. */
  motion: {
    /** The cross-fade between two slides. */
    slideTransitionMs: 750,
    /** Each podium place rises this long after the one before it (third, then second, then first). */
    podiumStaggerMs: 320,
    /** Each row of a list slides in this long after the one before it. */
    rowStaggerMs: 70,
  },

  /** Touch and keys: a swipe of at least this many pixels changes the slide; a tap pauses or resumes. */
  gesture: { swipeMinPx: 60, tapMaxPx: 12 },

  /** The thin bar that fills while a slide is on screen. Height in vh. */
  timerBar: { heightVh: 0.2 },

  /** Lists that are longer than their panel scroll by themselves, slowly. */
  autoScroll: {
    /** Speed for the ranked list beside the podium, in pixels per second. */
    pixelsPerSecond: 26,
    /** Rest at the top and at the bottom before scrolling the other way, as a share of one pass (0.12 = 12%). */
    restShare: 0.12,
    /** Never scroll faster than a full pass in this many seconds (keeps tiny overflows calm). */
    minPassSeconds: 6,
  },

  /** Most improved and new achievements: one card per student, in a grid. */
  cards: {
    /** Size of the student's picture, in vh. */
    photoVh: 13,
    /** The narrowest a card gets, in vh: the grid fits as many per row as the screen allows. */
    minWidthVh: 30,
  },

  /** The "Everyone" slide: all students of the board, alphabetical, with an encouraging message. Never a ranking. */
  everyone: {
    /** How many students fit on one screen without scrolling. More than this and the slide lasts longer and scrolls. */
    studentsPerScreen: 12,
    /** The slide never lasts longer than this, however many students there are. */
    maxSeconds: 60,
    /** Size of each student's picture, in vh. */
    photoVh: 13,
    /** The message changes this often. */
    messageSeconds: 6,
    /** Kind words, shown one after another. Same for every student: nothing here compares anyone. */
    messages: [
      'Every test is a chance to grow. Keep working hard for the next one!',
      'Small steps every day lead to big results.',
      'Mistakes are proof that you are trying. Keep going!',
      'Your best score is still ahead of you.',
      'Ask questions, stay curious, and never stop learning.',
      'Effort counts as much as marks. We are proud of every one of you!',
    ],
  },
} as const;

export type BoardConfigValues = typeof boardConfig;
