import { radius, sizes, spacing, transitions, typography, zIndex } from '../tokens';

/** Everything that does not change between light and dark. */
export const baseTheme = { spacing, typography, radius, sizes, transitions, zIndex } as const;
