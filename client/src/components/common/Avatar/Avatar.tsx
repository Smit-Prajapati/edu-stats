import MuiAvatar from '@mui/material/Avatar';
import { styled, transient } from '@/styles/styled';

interface AvatarProps {
  name: string;
  /** The photo's address (`photoUrl` from the API). Missing or null = initials. */
  src?: string | null;
  /** Pixels, or any CSS size (the smartboard sizes it from the screen height). */
  size?: number | string;
  /** Rounded square instead of a circle (the smartboard shows photos this way so faces are not cut off). */
  square?: boolean;
}

const Circle = styled(MuiAvatar, { shouldForwardProp: transient })<{ $size: number | string; $index: number; $square: boolean }>(({ theme, $size, $index, $square }) => {
  const variant = theme.app.variants[$index % theme.app.variants.length]!;
  return {
    width: $size,
    height: $size,
    flexShrink: 0,
    ...($square && { borderRadius: 0 }),
    backgroundColor: variant.bg,
    color: variant.ink,
    fontSize: typeof $size === 'number' ? Math.round($size * 0.38) : `calc(${$size} * 0.38)`,
    fontWeight: theme.app.typography.fontWeight.semibold,
    userSelect: 'none',
  };
});

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]!.toUpperCase())
    .join('');

/**
 * Round avatar (Material UI Avatar). Shows the student's photo when there is one (`src`), otherwise their initials
 * on a colour that is stable per name. If the photo cannot be loaded, Material UI falls back to the initials too,
 * never a broken image.
 */
export function Avatar({ name, src, size = 40, square = false }: AvatarProps) {
  const index = [...name].reduce((sum, ch) => sum + ch.charCodeAt(0), 0);
  return (
    <Circle $size={size} $index={index} $square={square} src={src || undefined} alt="" slotProps={{ img: { referrerPolicy: 'no-referrer' } }} aria-hidden>
      {initials(name)}
    </Circle>
  );
}
