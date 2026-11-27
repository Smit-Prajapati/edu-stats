import { apiClient } from '@/services/api/apiClient';
import { createQueryKeys } from '@/services/api/queryKeys';
import type {
  AuditItem,
  MarkEntry,
  Paginated,
  TeachingClass, TeachingStudent,
  TestDetail,
  TestListItem,
  TestOption,
  TestType,
} from '@/types/domain';

interface Envelope<T> {
  data: T;
}

export const testKeys = createQueryKeys('tests');
export const teachingKeys = createQueryKeys('teaching');
export const auditKeys = createQueryKeys('audit');

export interface CreateTestInput {
  classId: string;
  subjectId: string;
  name: string;
  type: TestType;
  typeLabel?: string;
  date: string;
  maxMarks: number;
  description?: string;
}

export type UpdateTestInput = Partial<Omit<CreateTestInput, 'classId' | 'subjectId'>>;

/** Tests, marks, a teacher's own classes and the activity log. Pure HTTP; reads take an AbortSignal. */
export const testsApi = {
  async options(signal?: AbortSignal): Promise<TestOption[]> {
    const res = await apiClient.get<Envelope<TestOption[]>>('/tests/options', { signal });
    return res.data.data;
  },
  async list(
    params: { page: number; pageSize: number; status?: string; classIds?: string; subjectIds?: string; owner?: 'mine' | 'others'; sort?: string; order?: 'asc' | 'desc' },
    signal?: AbortSignal,
  ): Promise<Paginated<TestListItem>> {
    const res = await apiClient.get<Paginated<TestListItem>>('/tests', { params, signal });
    return res.data;
  },
  async create(input: CreateTestInput): Promise<TestListItem> {
    const res = await apiClient.post<Envelope<TestListItem>>('/tests', input);
    return res.data.data;
  },
  async get(id: string, signal?: AbortSignal): Promise<TestDetail> {
    const res = await apiClient.get<Envelope<TestDetail>>(`/tests/${id}`, { signal });
    return res.data.data;
  },
  async update(id: string, input: UpdateTestInput): Promise<TestDetail> {
    const res = await apiClient.patch<Envelope<TestDetail>>(`/tests/${id}`, input);
    return res.data.data;
  },
  async saveMarks(id: string, input: { entries: MarkEntry[]; reason?: string }): Promise<TestDetail> {
    const res = await apiClient.put<Envelope<TestDetail>>(`/tests/${id}/marks`, input);
    return res.data.data;
  },
  async publish(id: string): Promise<TestDetail> {
    const res = await apiClient.post<Envelope<TestDetail>>(`/tests/${id}/publish`);
    return res.data.data;
  },

  /** The students of one of the teacher's own classes (name, roll number, photo). */
  async teachingStudents(classId: string, signal?: AbortSignal): Promise<TeachingStudent[]> {
    const res = await apiClient.get<Envelope<TeachingStudent[]>>(`/teaching/classes/${classId}/students`, { signal });
    return res.data.data;
  },
  async teachingClasses(signal?: AbortSignal): Promise<TeachingClass[]> {
    const res = await apiClient.get<Envelope<TeachingClass[]>>('/teaching/classes', { signal });
    return res.data.data;
  },

  async audit(
    params: { page: number; pageSize: number; action?: string; sort?: string; order?: 'asc' | 'desc' },
    signal?: AbortSignal,
  ): Promise<Paginated<AuditItem>> {
    const res = await apiClient.get<Paginated<AuditItem>>('/audit-logs', { params, signal });
    return res.data;
  },
};
