import { env } from './env';

/** Branding and product metadata. Change here (or via env), never in business logic. */
export const appConfig = {
  name: env.APP_NAME,
  tagline: 'Academic Performance & Student Growth',
} as const;
