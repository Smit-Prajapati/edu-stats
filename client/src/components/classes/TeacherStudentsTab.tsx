import { useQuery } from '@tanstack/react-query';
import { DataTable, EmptyState, PersonCell, type DataColumn } from '@/components/common';
import { teachingKeys, testsApi } from '@/services/tests/testsApi';
import type { TeachingStudent } from '@/types/domain';

const COLUMNS: DataColumn<TeachingStudent>[] = [
  { id: 'name', header: 'Student', cell: (s) => <PersonCell name={s.name} photoUrl={s.photoUrl} /> },
  { id: 'roll', header: 'Roll', width: '8rem', cell: (s) => s.rollNumber || '–' },
];

/** The students of one of the teacher's own classes: read-only, names and roll numbers only (no logins, no marks). */
export function TeacherStudentsTab({ classId }: { classId: string }) {
  const query = useQuery({
    queryKey: teachingKeys.detail(`students:${classId}`),
    queryFn: ({ signal }) => testsApi.teachingStudents(classId, signal),
  });
  return (
    <DataTable
      label="Students of the class"
      columns={COLUMNS}
      rows={query.data ?? []}
      loading={query.isLoading}
      error={Boolean(query.error && !query.data)}
      onRetry={() => void query.refetch()}
      empty={<EmptyState title="No students yet" description="Students added to this class by the principal appear here." />}
    />
  );
}
