import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { schoolApi } from '@/services/school/schoolApi';
import { classSubjectKeys, dashboardKeys, subjectKeys } from '@/services/school/schoolKeys';
import { testKeys } from '@/services/tests/testsApi';

export function useSubjectsPageData() {
  const subjects = useQuery({
    queryKey: subjectKeys.list(),
    queryFn: ({ signal }) => schoolApi.subjects(signal),
  });
  return {
    subjects: subjects.data ?? [],
    isLoading: subjects.isLoading,
    error: subjects.error,
    refetch: subjects.refetch,
  };
}

export function useCreateSubject() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { name: string; code?: string }) => schoolApi.createSubject(input),
    meta: { silent: true },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: subjectKeys.all });
      void qc.invalidateQueries({ queryKey: dashboardKeys.all });
    },
  });
}

/** Everything that shows a subject name: the subject list, class subjects, tests and their pickers. */
function useRefreshSubjects() {
  const qc = useQueryClient();
  return () => {
    for (const keys of [subjectKeys, classSubjectKeys, dashboardKeys, testKeys]) {
      void qc.invalidateQueries({ queryKey: keys.all });
    }
  };
}

export function useUpdateSubject() {
  const refresh = useRefreshSubjects();
  return useMutation({
    mutationFn: (v: { id: string; name: string; code?: string }) => schoolApi.updateSubject(v.id, { name: v.name, code: v.code }),
    meta: { silent: true },
    onSuccess: refresh,
  });
}

export function useDeleteSubject() {
  const refresh = useRefreshSubjects();
  return useMutation({
    mutationFn: (id: string) => schoolApi.deleteSubject(id),
    meta: { silent: true },
    onSuccess: refresh,
  });
}
