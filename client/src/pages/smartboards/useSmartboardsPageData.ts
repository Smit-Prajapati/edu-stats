import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import type { TableState } from '@/hooks/useTableState';
import { credentialKeys } from '@/services/school/schoolKeys';
import { smartboardKeys, smartboardsApi } from '@/services/smartboards/smartboardsApi';
import type { SmartboardInput } from '@/types/domain';

/** `statuses` undefined = every board; an empty list = nothing selected (no request, empty result). */
export function useSmartboardsPageData(table: TableState, statuses?: string[]) {
  const debouncedSearch = useDebouncedValue(table.search.trim());
  const filters = {
    page: table.page,
    pageSize: table.pageSize,
    search: debouncedSearch || undefined,
    status: statuses?.join(','),
    sort: table.sort?.id,
    order: table.sort?.order,
  };

  const nothing = statuses !== undefined && statuses.length === 0;
  const boards = useQuery({
    queryKey: smartboardKeys.list(filters),
    queryFn: ({ signal }) => smartboardsApi.list(filters, signal),
    enabled: !nothing,
  });

  return {
    boards: nothing ? [] : (boards.data?.data ?? []),
    total: nothing ? 0 : (boards.data?.meta.total ?? 0),
    isLoading: !nothing && boards.isLoading,
    error: boards.error,
    refetch: boards.refetch,
  };
}

function useRefreshBoards() {
  const qc = useQueryClient();
  return () => {
    void qc.invalidateQueries({ queryKey: smartboardKeys.all });
    void qc.invalidateQueries({ queryKey: credentialKeys.all });
  };
}

export function useCreateSmartboard() {
  const refresh = useRefreshBoards();
  return useMutation({
    mutationFn: (input: SmartboardInput) => smartboardsApi.create(input),
    meta: { silent: true },
    onSuccess: refresh,
  });
}

export function useUpdateSmartboard() {
  const refresh = useRefreshBoards();
  return useMutation({
    mutationFn: (v: { id: string; input: SmartboardInput }) => smartboardsApi.update(v.id, v.input),
    meta: { silent: true },
    onSuccess: refresh,
  });
}

export function useSmartboardActive() {
  const refresh = useRefreshBoards();
  return useMutation({
    mutationFn: (v: { id: string; active: boolean }) => (v.active ? smartboardsApi.reactivate(v.id) : smartboardsApi.deactivate(v.id)),
    meta: { silent: true },
    onSuccess: refresh,
  });
}

export function useResetSmartboardPassword() {
  const refresh = useRefreshBoards();
  return useMutation({
    mutationFn: (id: string) => smartboardsApi.resetPassword(id),
    meta: { silent: true },
    onSuccess: refresh,
  });
}
