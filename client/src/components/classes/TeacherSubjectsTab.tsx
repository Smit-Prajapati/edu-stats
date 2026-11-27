import { BookOpen } from 'lucide-react';
import { DataTable, EmptyState, IconCell, type DataColumn } from '@/components/common';

interface Subject {
  id: string;
  name: string;
}

const COLUMNS: DataColumn<Subject>[] = [{ id: 'subject', header: 'Subject you teach', cell: (s) => <IconCell icon={<BookOpen size={18} />} title={s.name} /> }];

/** The subjects the signed-in teacher teaches in this class (read-only; the principal assigns them). */
export function TeacherSubjectsTab({ subjects }: { subjects: Subject[] }) {
  return (
    <DataTable
      label="Subjects you teach in this class"
      columns={COLUMNS}
      rows={subjects}
      empty={<EmptyState title="No subjects" description="You lead this class but are not assigned a subject in it." />}
    />
  );
}
