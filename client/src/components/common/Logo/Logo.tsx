import logoSvg from '@/assets/logo.svg?raw';
import { appConfig } from '@/config/appConfig';
import { styled } from '@/styles/styled';

const Mark = styled('span', { shouldForwardProp: (p) => p !== '$inherit' })<{ $inherit: boolean }>(({ theme, $inherit }) => ({
  display: 'inline-flex',
  flexShrink: 0,
  // The brand colour chosen in Settings (the selected preset).
  color: $inherit ? 'inherit' : theme.app.colors.primary,
  '& svg': { width: '100%', height: '100%' },
}));

interface LogoProps {
  /** Side of the square logo, in pixels or any CSS size. */
  size?: number | string;
  /** Take the colour of the surrounding text instead of the brand colour (for a coloured background). */
  inherit?: boolean;
}

/**
 * The product mark: one colour, no background, drawn in the brand colour of the selected preset (Settings). The shapes
 * are in `src/assets/logo.svg`; swap that file to change the logo everywhere (`favicon.svg` is the same mark for the
 * browser tab until the app sets a coloured one, see `useFavicon`).
 */
export function Logo({ size = 32, inherit = false }: LogoProps) {
  return (
    <Mark $inherit={inherit} role="img" aria-label={`${appConfig.name} logo`} style={{ width: size, height: size }} dangerouslySetInnerHTML={{ __html: logoSvg }} />
  );
}
