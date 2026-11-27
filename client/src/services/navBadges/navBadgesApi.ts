import { apiClient } from '@/services/api/apiClient';
import { navBadgeKeys } from './navBadgesKeys';

export { navBadgeKeys };

/** Menu path → how many things are waiting behind it (only paths with something waiting are present). */
export type NavBadges = Record<string, number>;

export const navBadgesApi = {
  async get(signal?: AbortSignal): Promise<NavBadges> {
    const res = await apiClient.get<{ data: NavBadges }>('/nav-badges', { signal });
    return res.data.data;
  },
};
