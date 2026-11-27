import { BookOpen, Settings2 } from 'lucide-react';
import { useState } from 'react';
import { ClassSubjectsModal } from '@/components/classes/ClassSubjectsModal';
import { Button, DataTable, EmptyState, IconCell, Row, Stack, type DataColumn } from '@/components/common';
import { useClassSubjects } from '@/pages/classes/useClassesPageData';
import type { ClassItem, ClassSubjectItem } from '@/types/domain';

const COLUMNS: DataColumn<ClassSubjectItem>[] = [
  { id: 'subject', header: 'Subject', cell: (a) => <IconCell icon={<BookOpen size={18} />} title={a.subjectName} /> },
  { id: 'teacher', header: 'Teacher', cell: (a) => a.teacherName },
];

/** The subjects taught in one class and the teacher of each, with the button that opens the assign / remove dialog. */
export function ClassSubjectsTab({ cls }: { cls: ClassItem }) {
  const { assigned, isLoading } = useClassSubjects(cls.id);
  const [managing, setManaging] = useState(false);

  const manage = (
    <Button size="sm" startIcon={<Settings2 size={18} />} onClick={() => setManaging(true)}>
      Manage subjects
    </Button>
  );

  return (
    <Stack gap={4}>
      <Row justify="end">{manage}</Row>
      <DataTable
        label={`Subjects of ${cls.name}`}
        columns={COLUMNS}
        rows={assigned}
        loading={isLoading}
        empty={<EmptyState title="No subjects yet" description="Assign the subjects this class learns, and the teacher of each." action={manage} />}
      />
      <ClassSubjectsModal target={managing ? { id: cls.id, name: cls.name } : null} onClose={() => setManaging(false)} />
    </Stack>
  );
}
