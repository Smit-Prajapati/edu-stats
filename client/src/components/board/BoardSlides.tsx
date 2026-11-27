import { BoardSlideFrame, EveryoneBoard, PersonCards, PodiumBoard } from '@/components/common';
import { boardConfig } from '@/config/boardConfig';
import { useRotatingMessage } from '@/hooks/useRotatingMessage';
import { useBoardAchievements, useBoardImproved, useBoardLeaderboard, useBoardStudents } from '@/pages/board/useBoardData';
import type { BoardSlide } from '@/utils/board';

type SlideOf<K extends BoardSlide['kind']> = Extract<BoardSlide, { kind: K }>;

/*
 * Every slide keeps showing what it last had if a refresh fails (with a quiet "Reconnecting…"), and shows
 * skeletons, never a false "no points yet", while it has nothing to show at all.
 */

/** Top students by points: the top three on a podium, the rest of the top 10 beside it. Class names show only on the combined slide. */
function LeaderboardSlide({ slide }: { slide: SlideOf<'leaderboard'> }) {
  const query = useBoardLeaderboard(slide.classId, slide.subjectId);
  return (
    <BoardSlideFrame offline={query.isError}>
      <PodiumBoard
        rows={query.data ?? []}
        showClass={!slide.classId}
        loading={query.data === undefined}
        emptyTitle="No points yet"
        emptyDescription="Points appear here as soon as test results are published."
      />
    </BoardSlideFrame>
  );
}

function ImprovedSlide() {
  const query = useBoardImproved();
  return (
    <BoardSlideFrame offline={query.isError}>
      <PersonCards
        items={(query.data ?? []).map((r) => ({ key: `${r.rank}:${r.name}:${r.className}`, name: r.name, photoUrl: r.photoUrl, subtitle: r.className, rank: r.rank, value: `${r.points} pts` }))}
        loading={query.data === undefined}
        emptyTitle="Nobody to show yet"
        emptyDescription="Students who beat their last score on the same subject appear here."
      />
    </BoardSlideFrame>
  );
}

function AchievementsSlide() {
  const query = useBoardAchievements();
  return (
    <BoardSlideFrame offline={query.isError}>
      <PersonCards
        items={(query.data ?? []).map((a, i) => ({ key: `${i}:${a.name}:${a.title}`, name: a.name, photoUrl: a.photoUrl, subtitle: a.className, value: a.title, note: a.description }))}
        loading={query.data === undefined}
        emptyTitle="No achievements yet"
        emptyDescription="Achievements appear here as students earn them."
      />
    </BoardSlideFrame>
  );
}

/** Everyone, alphabetical, under a kind message. Not a ranking: no ranks, points or marks. */
function StudentsSlide({ seconds }: { seconds: number }) {
  const query = useBoardStudents();
  const message = useRotatingMessage(boardConfig.everyone.messages, boardConfig.everyone.messageSeconds);
  return (
    <BoardSlideFrame offline={query.isError}>
      <EveryoneBoard
        students={query.data ?? []}
        message={message}
        loading={query.data === undefined}
        cycleSeconds={seconds}
        emptyTitle="No students yet"
        emptyDescription="Students appear here once they are added to the board's classes."
      />
    </BoardSlideFrame>
  );
}

/** The slide currently on screen. Only this one loads and refreshes its points (the roster is read by the page too). */
export function BoardSlideView({ slide, seconds }: { slide: BoardSlide; seconds: number }) {
  switch (slide.kind) {
    case 'leaderboard':
      return <LeaderboardSlide slide={slide} />;
    case 'improved':
      return <ImprovedSlide />;
    case 'achievements':
      return <AchievementsSlide />;
    case 'students':
      return <StudentsSlide seconds={seconds} />;
  }
}
