/**
 * How common components style themselves: `styled(MuiComponent)` with props the theme can read.
 *
 * - Import `styled` from here (it is MUI's), never from 'styled-components'.
 * - Pass `shouldForwardProp: transient` so `$`-prefixed style props never reach the DOM or the MUI component.
 * - Read tokens as `theme.app.colors.x`, `theme.app.radius.x`, ...; spacing as `theme.spacing(n)`.
 * - No `style={}` and no `sx={}` in pages or features: styling lives in a common component.
 */
export { styled, alpha, keyframes } from '@mui/material/styles';

export const transient = (prop: PropertyKey) => !String(prop).startsWith('$');
