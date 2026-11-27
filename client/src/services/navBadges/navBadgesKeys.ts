import { createQueryKeys } from '@/services/api/queryKeys';

/** Kept apart from the API file so the query client can invalidate it without importing the HTTP client. */
export const navBadgeKeys = createQueryKeys('nav-badges');
