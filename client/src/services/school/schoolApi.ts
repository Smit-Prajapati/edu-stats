import { apiClient } from '@/services/api/apiClient';
import { authHttp } from '@/services/api/httpClients';
import type {
  ClassItem,
  ClassSubjectItem,
  IssuedCredentials,
  MarksPendingSummary,
  Paginated,
  SchoolSummary,
  StudentItem,
  SubjectItem,
  StudentImpact,
  TeacherImpact,
  TeacherItem,
  TeacherOption,
} from '@/types/domain';

interface Envelope<T> {
  data: T;
}

export interface RegisterSchoolInput {
  schoolName: string;
  principalName: string;
  gender?: 'male' | 'female' | 'other' | null;
  email: string;
  password: string;
  academicYear: { name: string; startsOn: string; endsOn: string };
}

export interface TeacherInput {
  firstName: string;
  lastName: string;
  /** null clears it; leave out to keep it. */
  gender?: 'male' | 'female' | 'other' | null;
}

export interface StudentInput {
  firstName: string;
  middleName?: string;
  lastName: string;
  rollNumber?: string;
  classId: string;
  gender?: 'male' | 'female' | 'other' | null;
}

export type PersonKind = 'teachers' | 'students';
export type PersonStatus = 'active' | 'inactive';

/** Query for the paginated people lists (server-side search, sort and paging). */
export interface PeopleListParams {
  page: number;
  pageSize: number;
  search?: string;
  /** Comma-separated PersonStatus values; omit for everyone. */
  status?: string;
  /** Comma-separated: male, female, other, unspecified. */
  gender?: string;
  sort?: string;
  order?: 'asc' | 'desc';
}

export interface DeactivateTeacherInput {
  classTeachers: { classId: string; teacherId: string }[];
  subjects: { assignmentId: string; teacherId: string }[];
}

export interface DeactivateStudentInput {
  reason: 'left_school' | 'transferred' | 'other';
  note?: string;
}

/**
 * School-structure endpoints (dashboard, classes, subjects, teachers, students).
 * Pure HTTP: every read accepts TanStack Query's AbortSignal; nothing here shows UI.
 */
export const schoolApi = {
  /** Creates a pending registration. The school cannot sign in until a platform admin approves it. */
  async register(input: RegisterSchoolInput): Promise<void> {
    await authHttp.post('/auth/register-school', input);
  },

  async summary(signal?: AbortSignal): Promise<SchoolSummary> {
    const res = await apiClient.get<Envelope<SchoolSummary>>('/dashboard/summary', { signal });
    return res.data.data;
  },

  /** Tests waiting for marks (drafts whose date has passed): a teacher's own, or the whole school's. */
  async marksPending(signal?: AbortSignal): Promise<MarksPendingSummary> {
    const res = await apiClient.get<Envelope<MarksPendingSummary>>('/dashboard/marks-pending', { signal });
    return res.data.data;
  },

  async classes(signal?: AbortSignal): Promise<ClassItem[]> {
    const res = await apiClient.get<Envelope<ClassItem[]>>('/classes', { signal });
    return res.data.data;
  },
  async createClass(input: { name: string; classTeacherId: string }): Promise<ClassItem> {
    const res = await apiClient.post<Envelope<ClassItem>>('/classes', input);
    return res.data.data;
  },

  async updateClass(id: string, input: { name: string; classTeacherId: string }): Promise<ClassItem> {
    const res = await apiClient.patch<Envelope<ClassItem>>(`/classes/${id}`, input);
    return res.data.data;
  },

  async classSubjects(classId: string, signal?: AbortSignal): Promise<ClassSubjectItem[]> {
    const res = await apiClient.get<Envelope<ClassSubjectItem[]>>(`/classes/${classId}/subjects`, { signal });
    return res.data.data;
  },
  async assignSubject(classId: string, input: { subjectId: string; teacherId: string }): Promise<ClassSubjectItem> {
    const res = await apiClient.post<Envelope<ClassSubjectItem>>(`/classes/${classId}/subjects`, input);
    return res.data.data;
  },
  async removeClassSubject(classId: string, assignmentId: string): Promise<void> {
    await apiClient.delete(`/classes/${classId}/subjects/${assignmentId}`);
  },

  async subjects(signal?: AbortSignal): Promise<SubjectItem[]> {
    const res = await apiClient.get<Envelope<SubjectItem[]>>('/subjects', { signal });
    return res.data.data;
  },
  async createSubject(input: { name: string; code?: string }): Promise<SubjectItem> {
    const res = await apiClient.post<Envelope<SubjectItem>>('/subjects', input);
    return res.data.data;
  },
  async updateSubject(id: string, input: { name: string; code?: string }): Promise<SubjectItem> {
    const res = await apiClient.patch<Envelope<SubjectItem>>(`/subjects/${id}`, input);
    return res.data.data;
  },
  /** Fails with a 409 explaining what still uses the subject. */
  async deleteSubject(id: string): Promise<void> {
    await apiClient.delete(`/subjects/${id}`);
  },

  async teachers(params: PeopleListParams, signal?: AbortSignal): Promise<Paginated<TeacherItem>> {
    const res = await apiClient.get<Paginated<TeacherItem>>('/teachers', { params, signal });
    return res.data;
  },
  async updateTeacher(id: string, input: TeacherInput): Promise<void> {
    await apiClient.patch(`/teachers/${id}`, input);
  },
  async teacherOptions(signal?: AbortSignal): Promise<TeacherOption[]> {
    const res = await apiClient.get<Envelope<TeacherOption[]>>('/teachers/options', { signal });
    return res.data.data;
  },
  async createTeacher(input: TeacherInput): Promise<{ teacher: TeacherItem; credentials: IssuedCredentials }> {
    const res = await apiClient.post<Envelope<{ teacher: TeacherItem; credentials: IssuedCredentials }>>('/teachers', input);
    return res.data.data;
  },

  async students(
    params: PeopleListParams & { classIds?: string },
    signal?: AbortSignal,
  ): Promise<Paginated<StudentItem>> {
    const res = await apiClient.get<Paginated<StudentItem>>('/students', { params, signal });
    return res.data;
  },
  async updateStudent(id: string, input: StudentInput): Promise<void> {
    await apiClient.patch(`/students/${id}`, input);
  },
  async createStudent(input: StudentInput): Promise<{ student: StudentItem; credentials: IssuedCredentials }> {
    const res = await apiClient.post<Envelope<{ student: StudentItem; credentials: IssuedCredentials }>>('/students', input);
    return res.data.data;
  },

  async teacherImpact(id: string, signal?: AbortSignal): Promise<TeacherImpact> {
    const res = await apiClient.get<Envelope<TeacherImpact>>(`/teachers/${id}/impact`, { signal });
    return res.data.data;
  },
  async deactivateTeacher(id: string, input: DeactivateTeacherInput): Promise<void> {
    await apiClient.post(`/teachers/${id}/deactivate`, input);
  },
  async studentImpact(id: string, signal?: AbortSignal): Promise<StudentImpact> {
    const res = await apiClient.get<Envelope<StudentImpact>>(`/students/${id}/impact`, { signal });
    return res.data.data;
  },
  async deactivateStudent(id: string, input: DeactivateStudentInput): Promise<void> {
    await apiClient.post(`/students/${id}/deactivate`, input);
  },
  async reactivatePerson(kind: PersonKind, id: string, classId?: string): Promise<void> {
    await apiClient.post(`/${kind}/${id}/reactivate`, kind === 'students' ? { classId } : {});
  },
  /** Permanent. Only succeeds for accounts with no history; the username must be typed to confirm. */
  async deletePerson(kind: PersonKind, id: string, username: string): Promise<void> {
    await apiClient.post(`/${kind}/${id}/delete`, { username });
  },

  /** View-only lookup of a person's initial login details (principals/admins). */
  async credentials(kind: PersonKind | 'smartboards', id: string, signal?: AbortSignal): Promise<IssuedCredentials> {
    const res = await apiClient.get<Envelope<IssuedCredentials>>(`/${kind}/${id}/credentials`, { signal });
    return res.data.data;
  },
};
