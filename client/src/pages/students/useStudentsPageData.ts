import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import type { TableState } from '@/hooks/useTableState';
import { schoolApi, type PersonStatus, type StudentInput } from '@/services/school/schoolApi';
import { classKeys, dashboardKeys, studentKeys } from '@/services/school/schoolKeys';

interface Filters {
  /** undefined = every class; an empty list = nothing selected (no request, empty result). */
  classIds?: string[];
  /** undefined = everyone; an empty list = nothing selected. */
  statuses?: PersonStatus[];
  /** undefined = everyone; an empty list = nothing selected. */
  genders?: string[];
}

/** Coordinates the independent queries the Students page needs. */
export function useStudentsPageData(table: TableState, { classIds, statuses, genders }: Filters) {
  const debouncedSearch = useDebouncedValue(table.search.trim());
  const filters = {
    page: table.page,
    pageSize: table.pageSize,
    search: debouncedSearch || undefined,
    classIds: classIds?.join(','),
    status: statuses?.join(','),
    gender: genders?.join(','),
    sort: table.sort?.id,
    order: table.sort?.order,
  };

  const nothing = classIds?.length === 0 || statuses?.length === 0 || genders?.length === 0;
  const students = useQuery({
    queryKey: studentKeys.list(filters),
    queryFn: ({ signal }) => schoolApi.students(filters, signal),
    enabled: !nothing,
  });
  const classes = useQuery({
    queryKey: classKeys.list(),
    queryFn: ({ signal }) => schoolApi.classes(signal),
  });

  return {
    students: nothing ? [] : (students.data?.data ?? []),
    total: nothing ? 0 : (students.data?.meta.total ?? 0),
    classes: classes.data ?? [],
    isLoading: !nothing && students.isLoading,
    isLoadingClasses: classes.isLoading,
    error: students.error,
    refetch: students.refetch,
  };
}

export function useCreateStudent() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: StudentInput) => schoolApi.createStudent(input),
    meta: { silent: true },
    onSuccess: () => {
      // class cards show student counts, so they change too
      void qc.invalidateQueries({ queryKey: studentKeys.all });
      void qc.invalidateQueries({ queryKey: classKeys.all });
      void qc.invalidateQueries({ queryKey: dashboardKeys.all });
    },
  });
}

export function useUpdateStudent() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { id: string; input: StudentInput }) => schoolApi.updateStudent(v.id, v.input),
    meta: { silent: true },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: studentKeys.all });
      void qc.invalidateQueries({ queryKey: classKeys.all }); // class counts change when someone moves class
    },
  });
}
