import { useTheme } from '@mui/material/styles';
import { alpha } from '@/styles/styled';
import { boardAccentOf, type AppTheme } from '@/styles/themes';

/*
 * The board's two looks. Obsidian (dark): flat black, a single gold colour, and panels that fade out at their ends
 * instead of having a hard box. Daylight (light): white and the brand colour, panels are solid raised cards with
 * rounded corners. Components ask for a panel here and never decide the look themselves.
 */

type ThemeLike = { app: AppTheme };
export const isSolid = (theme: ThemeLike) => boardAccentOf(theme.app).panels === 'solid';

/** Photos are square in Obsidian and round in Daylight. */
export const usePhotosSquare = () => !isSolid(useTheme());

/** A wide panel (a row, a banner). Obsidian: lines on top and bottom fading towards the sides. Daylight: a raised card. */
export const boardRow = (theme: ThemeLike, strength = 1) => {
  const gold = boardAccentOf(theme.app).gold;
  if (isSolid(theme)) {
    return {
      border: `1px solid ${strength > 1 ? alpha(gold, 0.45) : theme.app.colors.border}`,
      borderRadius: theme.app.radius.lg,
      backgroundColor: theme.app.colors.surface,
      boxShadow: theme.app.shadows.card,
    };
  }
  return {
    borderTop: '1px solid',
    borderBottom: '1px solid',
    borderLeft: 0,
    borderRight: 0,
    borderRadius: 0,
    borderImage: `linear-gradient(90deg, transparent, ${alpha(gold, 0.55 * strength)} 50%, transparent) 1`,
    backgroundImage: `linear-gradient(90deg, transparent, ${alpha(gold, 0.1 * strength)} 50%, transparent)`,
  };
};

/** A tall panel (a podium block). Obsidian: lines on the sides fading towards top and bottom. Daylight: a tinted block with rounded top corners. */
export const boardColumn = (theme: ThemeLike, strength = 1) => {
  const gold = boardAccentOf(theme.app).gold;
  if (isSolid(theme)) {
    return {
      border: 0,
      borderRadius: `${theme.app.radius.lg} ${theme.app.radius.lg} 0 0`,
      backgroundColor: alpha(gold, 0.1 * Math.min(strength, 1.4)),
    };
  }
  return {
    borderLeft: '1px solid',
    borderRight: '1px solid',
    borderTop: 0,
    borderBottom: 0,
    borderRadius: 0,
    borderImage: `linear-gradient(180deg, transparent, ${alpha(gold, 0.55 * strength)} 50%, transparent) 1`,
    backgroundImage: `linear-gradient(180deg, transparent, ${alpha(gold, 0.08 * strength)} 50%, transparent)`,
  };
};
