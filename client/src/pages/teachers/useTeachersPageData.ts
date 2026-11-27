import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import type { TableState } from '@/hooks/useTableState';
import { schoolApi, type PersonStatus, type TeacherInput } from '@/services/school/schoolApi';
import { classKeys, classSubjectKeys, dashboardKeys, teacherKeys } from '@/services/school/schoolKeys';
import { testKeys } from '@/services/tests/testsApi';

/** `statuses` undefined = everyone; an empty list = nothing selected (no request, empty result). */
export function useTeachersPageData(table: TableState, statuses?: PersonStatus[], genders?: string[]) {
  const debouncedSearch = useDebouncedValue(table.search.trim());
  const filters = {
    page: table.page,
    pageSize: table.pageSize,
    search: debouncedSearch || undefined,
    status: statuses?.join(','),
    gender: genders?.join(','),
    sort: table.sort?.id,
    order: table.sort?.order,
  };

  const nothing = (statuses !== undefined && statuses.length === 0) || (genders !== undefined && genders.length === 0);
  const teachers = useQuery({
    queryKey: teacherKeys.list(filters),
    queryFn: ({ signal }) => schoolApi.teachers(filters, signal),
    enabled: !nothing,
  });

  return {
    teachers: nothing ? [] : (teachers.data?.data ?? []),
    total: nothing ? 0 : (teachers.data?.meta.total ?? 0),
    isLoading: !nothing && teachers.isLoading,
    error: teachers.error,
    refetch: teachers.refetch,
  };
}

export function useCreateTeacher() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: TeacherInput) => schoolApi.createTeacher(input),
    meta: { silent: true },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: teacherKeys.all }); // lists AND the teacher pickers
      void qc.invalidateQueries({ queryKey: dashboardKeys.all });
    },
  });
}

export function useUpdateTeacher() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { id: string; input: TeacherInput }) => schoolApi.updateTeacher(v.id, v.input),
    meta: { silent: true },
    onSuccess: () => {
      // the name is shown on teacher lists, class teachers, class subjects and tests
      void qc.invalidateQueries({ queryKey: teacherKeys.all });
      void qc.invalidateQueries({ queryKey: classKeys.all });
      void qc.invalidateQueries({ queryKey: classSubjectKeys.all });
      void qc.invalidateQueries({ queryKey: testKeys.all });
    },
  });
}
