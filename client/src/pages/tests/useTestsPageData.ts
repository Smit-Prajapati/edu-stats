import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { TableState } from '@/hooks/useTableState';
import { testKeys, testsApi, type CreateTestInput } from '@/services/tests/testsApi';
import type { TestFilterStatus } from '@/types/domain';

interface TestFilters {
  /** undefined = no restriction; an empty list = nothing selected (no request, empty result). */
  statuses?: TestFilterStatus[];
  classIds?: string[];
  subjectIds?: string[];
  /** Teachers: only their own tests, or only the others'. Left out = all they may see. */
  owner?: 'mine' | 'others';
}

export function useTestsPageData(table: TableState, { statuses, classIds, subjectIds, owner }: TestFilters) {
  const filters = {
    page: table.page,
    pageSize: table.pageSize,
    status: statuses?.join(','),
    classIds: classIds?.join(','),
    subjectIds: subjectIds?.join(','),
    owner,
    sort: table.sort?.id,
    order: table.sort?.order,
  };
  const nothing = statuses?.length === 0 || classIds?.length === 0 || subjectIds?.length === 0;
  const tests = useQuery({
    queryKey: testKeys.list(filters),
    queryFn: ({ signal }) => testsApi.list(filters, signal),
    enabled: !nothing,
  });

  return {
    tests: nothing ? [] : (tests.data?.data ?? []),
    total: nothing ? 0 : (tests.data?.meta.total ?? 0),
    isLoading: !nothing && tests.isLoading,
    error: tests.error,
    refetch: tests.refetch,
  };
}

/** Class + subject pairs the signed-in user can make tests for. Also the options of the class/subject filters. */
export function useTestOptions() {
  const options = useQuery({
    queryKey: testKeys.detail('options'),
    queryFn: ({ signal }) => testsApi.options(signal),
  });
  return { options: options.data ?? [], isLoadingOptions: options.isLoading };
}

export function useCreateTest() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateTestInput) => testsApi.create(input),
    meta: { silent: true },
    onSuccess: () => qc.invalidateQueries({ queryKey: testKeys.all }),
  });
}
