import { useQuery } from '@tanstack/react-query';
import { navBadgeKeys, navBadgesApi, type NavBadges } from '@/services/navBadges/navBadgesApi';

/** How often the menu checks again by itself, besides when the window regains focus or something was saved. */
const REFRESH_MS = 2 * 60_000;

const NONE: NavBadges = {};

/**
 * What is waiting behind each menu entry (upcoming tests, open reward requests, tests without marks...), keyed by the
 * entry's path. Failing quietly is right: a menu without dots is still a working menu.
 */
export function useNavBadges(enabled = true): NavBadges {
  const query = useQuery({
    queryKey: navBadgeKeys.all,
    queryFn: ({ signal }) => navBadgesApi.get(signal),
    enabled,
    meta: { silent: true },
    refetchInterval: REFRESH_MS,
    refetchOnWindowFocus: true,
  });
  return query.data ?? NONE;
}
