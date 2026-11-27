import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  schoolApi,
  type DeactivateStudentInput,
  type DeactivateTeacherInput,
  type PersonKind,
} from '@/services/school/schoolApi';
import { testKeys } from '@/services/tests/testsApi';
import { classKeys, classSubjectKeys, dashboardKeys, studentKeys, teacherKeys } from '@/services/school/schoolKeys';

/** What a teacher is still responsible for; loaded only while a dialog for them is open. */
export function useTeacherImpact(id: string | null) {
  return useQuery({
    queryKey: teacherKeys.detail(`impact:${id}`),
    queryFn: ({ signal }) => schoolApi.teacherImpact(id!, signal),
    enabled: id !== null,
    staleTime: 0,
    gcTime: 0,
  });
}

export function useStudentImpact(id: string | null) {
  return useQuery({
    queryKey: studentKeys.detail(`impact:${id}`),
    queryFn: ({ signal }) => schoolApi.studentImpact(id!, signal),
    enabled: id !== null,
    staleTime: 0,
    gcTime: 0,
  });
}

/** Everything a change of staff or enrolment can affect (lists, pickers, class cards, counts). */
function useRefreshPeople() {
  const qc = useQueryClient();
  return () => {
    for (const keys of [teacherKeys, studentKeys, classKeys, classSubjectKeys, dashboardKeys]) {
      void qc.invalidateQueries({ queryKey: keys.all });
    }
    void qc.invalidateQueries({ queryKey: testKeys.all });
  };
}

export function useDeactivateTeacher() {
  const refresh = useRefreshPeople();
  return useMutation({
    mutationFn: (v: { id: string; input: DeactivateTeacherInput }) => schoolApi.deactivateTeacher(v.id, v.input),
    meta: { silent: true },
    onSuccess: refresh,
  });
}

export function useDeactivateStudent() {
  const refresh = useRefreshPeople();
  return useMutation({
    mutationFn: (v: { id: string; input: DeactivateStudentInput }) => schoolApi.deactivateStudent(v.id, v.input),
    meta: { silent: true },
    onSuccess: refresh,
  });
}

export function useReactivatePerson(kind: PersonKind) {
  const refresh = useRefreshPeople();
  return useMutation({
    mutationFn: (v: { id: string; classId?: string }) => schoolApi.reactivatePerson(kind, v.id, v.classId),
    meta: { silent: true },
    onSuccess: refresh,
  });
}

export function useDeletePerson(kind: PersonKind) {
  const refresh = useRefreshPeople();
  return useMutation({
    mutationFn: (v: { id: string; username: string }) => schoolApi.deletePerson(kind, v.id, v.username),
    meta: { silent: true },
    onSuccess: refresh,
  });
}
