import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import type { TableState } from '@/hooks/useTableState';
import { rewardKeys, rewardsApi } from '@/services/rewards/rewardsApi';
import type { RewardInput } from '@/types/domain';

/** `statuses` undefined = every reward; an empty list = nothing selected (no request, empty result). */
export function useRewardsPageData(table: TableState, statuses?: string[]) {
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
  const rewards = useQuery({
    queryKey: rewardKeys.list(filters),
    queryFn: ({ signal }) => rewardsApi.list(filters, signal),
    enabled: !nothing,
  });

  return {
    rewards: nothing ? [] : (rewards.data?.data ?? []),
    total: nothing ? 0 : (rewards.data?.meta.total ?? 0),
    isLoading: !nothing && rewards.isLoading,
    error: rewards.error,
    refetch: rewards.refetch,
  };
}

function useRefreshRewards() {
  const qc = useQueryClient();
  return () => qc.invalidateQueries({ queryKey: rewardKeys.all });
}

export function useCreateReward() {
  const refresh = useRefreshRewards();
  return useMutation({
    mutationFn: (input: RewardInput) => rewardsApi.create(input),
    meta: { silent: true }, // the form shows the error inline
    onSuccess: refresh,
  });
}

export function useUpdateReward() {
  const refresh = useRefreshRewards();
  return useMutation({
    mutationFn: (v: { id: string; input: RewardInput }) => rewardsApi.update(v.id, v.input),
    meta: { silent: true },
    onSuccess: refresh,
  });
}

export function useRewardActive() {
  const refresh = useRefreshRewards();
  return useMutation({
    mutationFn: (v: { id: string; active: boolean }) => rewardsApi.setActive(v.id, v.active),
    meta: { silent: true },
    onSuccess: refresh,
  });
}
