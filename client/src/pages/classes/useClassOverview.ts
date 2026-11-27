import { useQuery } from '@tanstack/react-query';
import { testKeys, testsApi } from '@/services/tests/testsApi';

/**
 * How many tests of a class are in a status ("draft" = upcoming, "pending" = date passed without marks), read as the
 * total of a one-row page. Its own query so a slow count never holds up the rest of the class page.
 */
export function useClassTestCount(classId: string, status: 'draft' | 'pending', enabled = true) {
  const filters = { page: 1, pageSize: 1, status, classIds: classId };
  const query = useQuery({
    queryKey: testKeys.list(filters),
    queryFn: ({ signal }) => testsApi.list(filters, signal),
    enabled,
  });
  return { count: query.data?.meta.total, isLoading: query.isLoading };
}
