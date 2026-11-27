import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { schoolApi } from '@/services/school/schoolApi';
import { classKeys, classSubjectKeys, dashboardKeys, studentKeys } from '@/services/school/schoolKeys';
import { teachingKeys, testKeys } from '@/services/tests/testsApi';

export function useClassesPageData() {
  const classes = useQuery({
    queryKey: classKeys.list(),
    queryFn: ({ signal }) => schoolApi.classes(signal),
  });
  return { classes: classes.data ?? [], isLoading: classes.isLoading, error: classes.error, refetch: classes.refetch };
}

export function useCreateClass() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { name: string; classTeacherId: string }) => schoolApi.createClass(input),
    meta: { silent: true }, // the modal shows the error inline
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: classKeys.all });
      void qc.invalidateQueries({ queryKey: dashboardKeys.all });
    },
  });
}

export function useUpdateClass() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { id: string; name: string; classTeacherId: string }) =>
      schoolApi.updateClass(v.id, { name: v.name, classTeacherId: v.classTeacherId }),
    meta: { silent: true },
    onSuccess: () => {
      // the class name and class teacher show on students, tests and the teacher's own classes too
      for (const keys of [classKeys, studentKeys, dashboardKeys, testKeys, teachingKeys]) {
        void qc.invalidateQueries({ queryKey: keys.all });
      }
    },
  });
}

/** Subjects taught in one class (and by whom). Loads only while the dialog is open. */
export function useClassSubjects(classId: string | null) {
  const qc = useQueryClient();
  const key = classSubjectKeys.list({ classId });

  const subjects = useQuery({
    queryKey: key,
    queryFn: ({ signal }) => schoolApi.classSubjects(classId!, signal),
    enabled: classId !== null,
  });

  const assign = useMutation({
    mutationFn: (input: { subjectId: string; teacherId: string }) => schoolApi.assignSubject(classId!, input),
    meta: { silent: true },
    onSuccess: () => qc.invalidateQueries({ queryKey: key }),
  });

  const remove = useMutation({
    mutationFn: (assignmentId: string) => schoolApi.removeClassSubject(classId!, assignmentId),
    onSuccess: () => qc.invalidateQueries({ queryKey: key }),
  });

  return { assigned: subjects.data ?? [], isLoading: subjects.isLoading, assign, remove };
}
