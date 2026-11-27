import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import type { TableState } from '@/hooks/useTableState';
import { meKeys } from '@/services/me/meApi';
import { pointsKeys } from '@/services/points/pointsApi';
import { redemptionKeys, redemptionsApi, type RedemptionDecision } from '@/services/rewards/rewardsApi';

/** `statuses` undefined = every status; an empty list = nothing selected (no request, empty result). */
export function useRedemptionsPageData(table: TableState, statuses?: string[]) {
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
  const redemptions = useQuery({
    queryKey: redemptionKeys.list(filters),
    queryFn: ({ signal }) => redemptionsApi.list(filters, signal),
    enabled: !nothing,
  });

  return {
    redemptions: nothing ? [] : (redemptions.data?.data ?? []),
    total: nothing ? 0 : (redemptions.data?.meta.total ?? 0),
    isLoading: !nothing && redemptions.isLoading,
    error: redemptions.error,
    refetch: redemptions.refetch,
  };
}

export function useDecideRedemption() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { id: string; decision: RedemptionDecision; reason?: string }) => redemptionsApi.decide(v.id, v.decision, v.reason),
    meta: { silent: true }, // the dialog shows the error inline
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: redemptionKeys.all });
      // A rejection gives points back and restores stock, which students and the points screens show.
      void qc.invalidateQueries({ queryKey: pointsKeys.all });
      void qc.invalidateQueries({ queryKey: meKeys.all });
    },
  });
}
