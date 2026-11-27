import { useQuery } from '@tanstack/react-query';
import { Pencil } from 'lucide-react';
import { useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { ClassModal } from '@/components/classes/ClassModal';
import { ClassOverview } from '@/components/classes/ClassOverview';
import { ClassSubjectsTab } from '@/components/classes/ClassSubjectsTab';
import { TeacherStudentsTab } from '@/components/classes/TeacherStudentsTab';
import { TeacherSubjectsTab } from '@/components/classes/TeacherSubjectsTab';
import { AppLink, Button, ChipTabs, EmptyState, PageHeader, Skeleton, Stack, Text, type ChipTab } from '@/components/common';
import { PointsView } from '@/pages/points/PointsPage';
import { StudentsView } from '@/pages/students/StudentsPage';
import { TestsView } from '@/pages/tests/TestsPage';
import { schoolApi } from '@/services/school/schoolApi';
import { classKeys } from '@/services/school/schoolKeys';
import { teachingKeys, testsApi } from '@/services/tests/testsApi';
import { useAuthStore } from '@/store/authStore';
import type { ClassItem } from '@/types/domain';

/**
 * One class on its own page. Every tab is the same list as the full page (Students, Tests, Points), already limited to
 * this class, so nothing needs a class filter. The full pages stay as they are for the whole school.
 * A principal or school admin gets every class and can change it; a teacher gets only the classes they lead or teach in,
 * with read-only students and subjects (their own) and the tests and points the server already limits to them.
 * The tab is kept in the address (`?tab=students`) so a link, a refresh or the back button lands on the same tab.
 */
export default function ClassDetailPage() {
  const { classId = '' } = useParams();
  const [params, setParams] = useSearchParams();
  const user = useAuthStore((s) => s.user);
  const permissions = user?.permissions ?? [];
  const isTeacher = user?.role === 'teacher';
  const canSeeTests = permissions.includes('tests:write');
  const canSeePoints = permissions.includes('points:view');
  const [editing, setEditing] = useState(false);

  // Principals read the school's classes; a teacher can only read their own (the server refuses the rest).
  const schoolClasses = useQuery({
    queryKey: classKeys.list(),
    queryFn: ({ signal }) => schoolApi.classes(signal),
    enabled: !isTeacher,
  });
  const ownClasses = useQuery({
    queryKey: teachingKeys.list(),
    queryFn: ({ signal }) => testsApi.teachingClasses(signal),
    enabled: isTeacher,
  });
  const isLoading = isTeacher ? ownClasses.isLoading : schoolClasses.isLoading;
  const error = isTeacher ? ownClasses.error : schoolClasses.error;

  const own = ownClasses.data?.find((c) => c.id === classId);
  const cls: ClassItem | undefined = isTeacher
    ? own && { id: own.id, name: own.name, academicYearId: '', classTeacher: { id: '', name: own.isClassTeacher ? 'You' : '' }, studentCount: own.studentCount }
    : schoolClasses.data?.find((c) => c.id === classId);

  const tabs: ChipTab[] = [
    { id: 'overview', label: 'Overview' },
    { id: 'students', label: 'Students' },
    { id: 'subjects', label: 'Subjects' },
    ...(canSeeTests ? [{ id: 'tests', label: 'Tests' }] : []),
    ...(canSeePoints ? [{ id: 'points', label: 'Points' }] : []),
  ];
  const wanted = params.get('tab') ?? 'overview';
  const active = tabs.some((t) => t.id === wanted) ? wanted : 'overview';
  const setTab = (id: string) => setParams(id === 'overview' ? {} : { tab: id }, { replace: true });
  const back = isTeacher ? { label: 'Dashboard', to: '/' } : { label: 'Classes', to: '/classes' };

  if (!isLoading && !cls) {
    return (
      <Stack gap={5}>
        <PageHeader title="Class" breadcrumbs={[{ label: 'Dashboard', to: '/' }, ...(isTeacher ? [] : [{ label: 'Classes', to: '/classes' }])]} />
        <EmptyState
          title={error ? 'Could not load this class' : 'Class not found'}
          description={isTeacher ? 'It is not one of your classes, or it was removed.' : 'It may have been removed, or it belongs to another academic year.'}
          action={<AppLink to={back.to}>Back to {back.label.toLowerCase()}</AppLink>}
        />
      </Stack>
    );
  }

  const summary = cls
    ? isTeacher
      ? `${own?.isClassTeacher ? 'You are the class teacher' : 'You teach in this class'} · ${cls.studentCount} ${cls.studentCount === 1 ? 'student' : 'students'}`
      : `Class teacher: ${cls.classTeacher.name} · ${cls.studentCount} ${cls.studentCount === 1 ? 'student' : 'students'}`
    : null;

  return (
    <Stack gap={5}>
      <PageHeader
        title={cls?.name ?? 'Class'}
        breadcrumbs={[
          { label: 'Dashboard', to: '/' },
          ...(isTeacher ? [] : [{ label: 'Classes', to: '/classes' }]),
          { label: cls?.name ?? '…' },
        ]}
        action={
          cls &&
          !isTeacher && (
            <Button size="sm" variant="secondary" startIcon={<Pencil size={16} />} onClick={() => setEditing(true)}>
              Edit class
            </Button>
          )
        }
      />
      {summary ? (
        <Text variant="small" tone="muted">
          {summary}
        </Text>
      ) : (
        <Skeleton width="16rem" height="1.25rem" />
      )}

      <ChipTabs tabs={tabs} activeId={active} onChange={setTab} aria-label="Class sections" />

      {cls && (
        <>
          {active === 'overview' && <ClassOverview cls={cls} canSeeTests={canSeeTests} canSeePoints={canSeePoints} subjectCount={isTeacher ? own?.subjects.length : undefined} />}
          {active === 'students' && (isTeacher ? <TeacherStudentsTab classId={cls.id} /> : <StudentsView classId={cls.id} />)}
          {active === 'subjects' && (isTeacher ? <TeacherSubjectsTab subjects={own?.subjects ?? []} /> : <ClassSubjectsTab cls={cls} />)}
          {active === 'tests' && canSeeTests && <TestsView classId={cls.id} />}
          {active === 'points' && canSeePoints && <PointsView classId={cls.id} />}
        </>
      )}
      {!isTeacher && <ClassModal open={editing} cls={cls ?? null} onClose={() => setEditing(false)} />}
    </Stack>
  );
}
