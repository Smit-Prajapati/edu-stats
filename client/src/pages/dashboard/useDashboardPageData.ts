import { useQuery } from '@tanstack/react-query';
import { schoolApi } from '@/services/school/schoolApi';
import { dashboardKeys } from '@/services/school/schoolKeys';

export function useDashboardPageData(enabled: boolean) {
  const summary = useQuery({
    queryKey: dashboardKeys.detail('summary'),
    queryFn: ({ signal }) => schoolApi.summary(signal),
    enabled,
  });
  return { summary: summary.data, isLoading: summary.isLoading, error: summary.error, refetch: summary.refetch };
}
