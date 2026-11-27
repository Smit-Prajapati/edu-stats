import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import { Crown, Trophy } from 'lucide-react';
import { useTheme } from '@mui/material/styles';
import { useLayoutEffect, useRef, useState } from 'react';
import { boardConfig } from '@/config/boardConfig';
import { alpha, styled, transient } from '@/styles/styled';
import { boardAccentOf } from '@/styles/themes';
import { useElementSize } from '@/hooks/useElementSize';
import { CROWN_SHARE, photoShare, placeWeight, podiumLayout, podiumSizes, type PodiumPlace, type PodiumTier } from '@/utils/boardLayout';
import { boardColumn, isSolid, usePhotosSquare } from './boardStyles';
import { Avatar } from '../Avatar/Avatar';
import { bob, glowPulse, pop, reduceMotion, rise } from './boardMotion';
import type { RankedEntry } from './types';

/*
 * The top students on a stage: the winner in the middle on the tallest block with the biggest photo, second place on
 * the left and third on the right, a little smaller each. Blocks rise, then the photos pop in, third place first.
 */

const Stage = styled(Box)(() => ({
  flex: 1,
  minHeight: 0,
  minWidth: 0,
  display: 'flex',
  alignItems: 'flex-end',
  justifyContent: 'center',
  gap: `${boardConfig.podium.gapVh}vh`,
}));

const Place = styled(Box, { shouldForwardProp: transient })<{ $weight: number }>(({ $weight }) => ({
  // A place gets room in proportion to how many students stand on it and how big their photos are.
  flex: `${$weight} 1 0`,
  minWidth: 0,
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'stretch',
}));

/** Everyone who shares this place, side by side above one block. */
/** The students of one place in a grid: as many rows as the layout chose, the last row centred. */
const People = styled(Box, { shouldForwardProp: transient })<{ $width: number }>(({ $width }) => ({
  alignSelf: 'center',
  width: $width,
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'flex-end',
  justifyContent: 'center',
}));

/** Photo and name pop in together once their block has risen. */
const Who = styled(Box, { shouldForwardProp: transient })<{ $delay: number }>(({ theme, $delay }) => ({
  flex: 'none',
  minWidth: 0,
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  gap: theme.app.spacing[2],
  paddingBottom: theme.app.spacing[3],
  animation: `${pop} 650ms cubic-bezier(0.2, 0, 0, 1) ${$delay}ms both`,
}));

const CrownIcon = styled(Box)(({ theme }) => ({
  display: 'flex',
  color: boardAccentOf(theme.app).medals[1],
  filter: `drop-shadow(0 0 1.2vh ${alpha(boardAccentOf(theme.app).medals[1], 0.6)})`,
  animation: `${bob} 2.6s ease-in-out infinite`,
  marginBottom: `-${theme.app.spacing[2]}`,
  [reduceMotion]: { animation: 'none' },
}));

/** A medal-coloured ring (gold, silver, bronze) with a glow; the winner's glow slowly pulses. */
const Ring = styled(Box, { shouldForwardProp: transient })<{ $tier: PodiumTier }>(({ theme, $tier }) => {
  const medal = boardAccentOf(theme.app).medals[$tier];
  return {
    padding: '0.6vh',
    ...(isSolid(theme) && { borderRadius: '50%' }),
    border: `${$tier === 1 ? 3 : 2}px solid ${medal}`,
    boxShadow: `0 0 ${$tier === 1 ? 4 : 2}vh ${alpha(medal, $tier === 1 ? 0.35 : 0.2)}`,
    ...($tier === 1 && { animation: `${glowPulse} 2.4s ease-in-out infinite`, [reduceMotion]: { animation: 'none' } }),
  };
});

const Name = styled(Typography, { shouldForwardProp: transient })<{ $tier: PodiumTier; $scale: number }>(({ theme, $tier, $scale }) => ({
  maxWidth: '100%',
  fontSize: `${($tier === 1 ? 3.6 : 2.8) * Math.max($scale, 0.7)}vh`,
  fontWeight: theme.app.typography.fontWeight.bold,
  lineHeight: theme.app.typography.lineHeight.tight,
  color: theme.app.colors.textStrong,
  textAlign: 'center',
  // Up to two lines, so a long name is shown in full rather than cut off.
  display: '-webkit-box',
  WebkitLineClamp: 2,
  WebkitBoxOrient: 'vertical',
  overflow: 'hidden',
  overflowWrap: 'anywhere',
}));

const ClassName = styled(Typography)(({ theme }) => ({
  maxWidth: '100%',
  fontSize: '1.9vh',
  color: theme.app.colors.textMuted,
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap',
}));

const Score = styled(Typography, { shouldForwardProp: transient })<{ $tier: PodiumTier; $scale: number }>(({ theme, $tier, $scale }) => ({
  fontSize: `${($tier === 1 ? 4.2 : 3.2) * Math.max($scale, 0.7)}vh`,
  fontWeight: theme.app.typography.fontWeight.bold,
  lineHeight: theme.app.typography.lineHeight.tight,
  color: boardAccentOf(theme.app).medals[$tier],
  fontVariantNumeric: 'tabular-nums',
  ...(theme.app.mode === 'dark' && { textShadow: `0 0 1.6vh ${alpha(boardAccentOf(theme.app).medals[$tier], 0.45)}` }),
}));

const Unit = styled('span')(({ theme }) => ({
  marginLeft: theme.app.spacing[1],
  fontSize: '0.5em',
  fontWeight: theme.app.typography.fontWeight.semibold,
  color: theme.app.colors.textMuted,
}));

/** The block the student stands on, with its place number: dark, with a glowing gold top edge. */
const Block = styled(Box, { shouldForwardProp: transient })<{ $height: number; $delay: number; $tier: PodiumTier }>(({ theme, $height, $delay, $tier }) => {
  const accent = boardAccentOf(theme.app);
  const look = accent.blocks?.[$tier];
  return {
    width: '100%',
    height: `${$height}vh`,
    display: 'flex',
    flexDirection: look ? 'column' : 'row',
    alignItems: look ? 'center' : 'flex-start',
    justifyContent: look ? 'flex-start' : 'center',
    paddingTop: theme.app.spacing[3],
    ...boardColumn(theme, 1.4),
    ...(look
      ? {
          // Daylight: a solid, rounded block with a darker edge standing behind it (right of 1st and 2nd, left of 3rd).
          backgroundColor: look.face,
          borderRadius: '2.2vh 2.2vh 0 0',
          boxShadow: `${$tier === 3 ? '-' : ''}1.1vh 0.9vh 0 ${look.edge}`,
        }
      : {
          // Obsidian: the winner's block has side lines that go from nothing, to full gold, back to nothing.
          ...($tier === 1 && { borderImage: `linear-gradient(180deg, transparent, ${accent.gold} 50%, transparent) 1` }),
          borderTop: `0.4vh solid ${accent.gold}`,
        }),
    transformOrigin: 'bottom',
    animation: `${rise} 650ms cubic-bezier(0.2, 0, 0, 1) ${$delay}ms both`,
  };
});

const Numeral = styled(Typography, { shouldForwardProp: transient })<{ $size: number; $tier: PodiumTier }>(({ theme, $size, $tier }) => ({
  fontSize: `${$size}vh`,
  fontWeight: theme.app.typography.fontWeight.bold,
  lineHeight: 1,
  color: boardAccentOf(theme.app).blocks?.[$tier].ink ?? theme.app.colors.textStrong,
  // The glow belongs to the dark scoreboard; on the light look it only smudges.
  ...(theme.app.mode === 'dark' && { textShadow: `0 0 2vh ${alpha(boardAccentOf(theme.app).goldDim, 0.7)}` }),
}));

/** A faint trophy under the place number on the solid blocks (Daylight). */
const TrophyMark = styled(Box, { shouldForwardProp: transient })<{ $tier: PodiumTier }>(({ theme, $tier }) => ({
  width: '7vh',
  height: '7vh',
  marginTop: theme.app.spacing[3],
  color: alpha(boardAccentOf(theme.app).blocks?.[$tier].ink ?? '#000', 0.35),
}));

interface PodiumProps {
  places: PodiumPlace<RankedEntry>[];
  /** Show the class under each name (leave off when the whole slide is one class). */
  showClass: boolean;
}

export function Podium({ places, showClass }: PodiumProps) {
  const square = usePhotosSquare();
  const theme = useTheme();
  const stagger = boardConfig.motion.podiumStaggerMs;
  const stageRef = useRef<HTMLDivElement>(null);
  const { width, height } = useElementSize(stageRef);
  const vh = typeof window === 'undefined' ? 0 : window.innerHeight / 100;
  // Wait for the first measurement: the layout is worked out in pixels from the real size of the stage.
  // What stands around each place's photos (frame, crown, name, points) as the screen really drew it, in pixels.
  // Kept for one stage size and one set of students only: a different one is measured afresh.
  const measureKey = `${width}x${height}:${showClass}:${places.map((p) => `${p.tier}-${p.rows.length}`).join(',')}`;
  const [measure, setMeasure] = useState<{ key: string; fixed: (number | undefined)[] }>({ key: '', fixed: [] });
  const measured = measure.key === measureKey ? measure.fixed : [];
  const layout = width > 0 && height > 0 ? podiumLayout(places, { width, height, vh }, showClass, measured) : [];
  const cell = (photoPx: number) => photoPx + vh * 1.2 + 6 + vh * boardConfig.podium.cellGapVh;

  // The text can wrap or size differently from the estimate, so measure the tallest student of every place and lay out
  // again with the real figure. A figure only ever grows (and only by more than a pixel), so this always settles.
  useLayoutEffect(() => {
    const stage = stageRef.current;
    if (!stage || layout.length === 0) return;
    const next = places.map((place, index) => {
      const placed = layout[index];
      const students = stage.children[index]?.children[0]?.children;
      if (!placed || !students || students.length === 0) return measured[index];
      const tallest = Math.max(...Array.from(students, (el) => (el as HTMLElement).offsetHeight));
      const fixed = Math.ceil(tallest - placed.photoPx * photoShare(place.tier));
      const old = measured[index];
      return old === undefined || fixed > old + 1 ? fixed : old;
    });
    if (next.some((v, i) => v !== measured[i])) setMeasure({ key: measureKey, fixed: next });
  });

  return (
    <Stage ref={stageRef} role="list" aria-label="Top students">
      {places.map(({ position, tier, rows }, index) => {
        const { blockVh, scale } = podiumSizes(tier, rows.length);
        const placed = layout[index];
        // The lowest block rises first, the winner's last.
        const blockDelay = (3 - tier) * stagger;
        return (
          <Place key={position} role="listitem" $weight={placeWeight(tier, rows.length)}>
            {placed && (
              <People $width={placed.cols * cell(placed.photoPx)}>
                {rows.map((row) => (
                  <Who key={`${row.name}:${row.className}`} $delay={blockDelay + 450} style={{ width: cell(placed.photoPx) }}>
                    {tier === 1 && (
                      <CrownIcon aria-hidden>
                        <Crown size={Math.round(placed.photoPx * CROWN_SHARE)} fill="currentColor" />
                      </CrownIcon>
                    )}
                    <Ring $tier={tier}>
                      <Avatar name={row.name} src={row.photoUrl} size={placed.photoPx} square={square} />
                    </Ring>
                    <Name $tier={tier} $scale={scale}>
                      {row.name}
                    </Name>
                    {showClass && row.className && <ClassName>{row.className}</ClassName>}
                    <Score $tier={tier} $scale={scale}>
                      {row.points}
                      <Unit>pts</Unit>
                    </Score>
                  </Who>
                ))}
              </People>
            )}
            <Block $height={blockVh} $delay={blockDelay} $tier={tier}>
              <Numeral $size={blockVh * 0.55} $tier={tier}>
                {rows[0]!.rank}
              </Numeral>
              {boardAccentOf(theme.app).blocks && blockVh >= 22 && (
                <TrophyMark $tier={tier} aria-hidden>
                  <Trophy size="100%" />
                </TrophyMark>
              )}
            </Block>
          </Place>
        );
      })}
    </Stage>
  );
}
