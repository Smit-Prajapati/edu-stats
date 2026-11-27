import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import type { TableState } from '@/hooks/useTableState';
import { platformApi, platformKeys, type SchoolStatus } from '@/services/platform/platformApi';

/** `statuses` undefined = every status; an empty list = nothing selected (no request, empty result). */
export function usePlatformSchoolsData(table: TableState, statuses?: SchoolStatus[]) {
  const debouncedSearch = useDebouncedValue(table.search.trim());
  const filters = {
    page: table.page,
    pageSize: table.pageSize,
    status: statuses?.join(','),
    search: debouncedSearch || undefined,
    sort: table.sort?.id,
    order: table.sort?.order,
  };
  const nothing = statuses?.length === 0;

  const schools = useQuery({
    queryKey: platformKeys.list(filters),
    queryFn: ({ signal }) => platformApi.schools(filters, signal),
    enabled: !nothing,
  });

  return {
    schools: nothing ? [] : (schools.data?.data ?? []),
    total: nothing ? 0 : (schools.data?.meta.total ?? 0),
    isLoading: !nothing && schools.isLoading,
    error: schools.error,
    refetch: schools.refetch,
  };
}

/** Approve or suspend. Errors surface through the global notifier (deduplicated). */
export function useSetSchoolStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: 'active' | 'suspended' }) => platformApi.setStatus(id, status),
    onSuccess: () => qc.invalidateQueries({ queryKey: platformKeys.all }),
  });
}
