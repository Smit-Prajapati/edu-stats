import { BookOpen, GraduationCap, School, Users } from 'lucide-react';
import { Button, Card, Columns, EmptyState, PageHeader, StatCard, Stack } from '@/components/common';
import { MarksPendingCard } from '@/components/dashboard/MarksPendingCard';
import { SetupChecklist } from '@/components/dashboard/SetupChecklist';
import { TeacherClasses } from '@/components/dashboard/TeacherClasses';
import { useAuthStore } from '@/store/authStore';
import StudentHomePage from '@/pages/student/StudentHomePage';
import { Roles } from '@/types/auth';
import { useDashboardPageData } from './useDashboardPageData';

function greeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}

function SchoolDashboard() {
  const user = useAuthStore((s) => s.user);
  const { summary, isLoading, error, refetch } = useDashboardPageData(true);
  const firstName = user?.name.split(' ')[0] ?? '';
  // School admins have no access to tests, so the count is for principals only (the API enforces it too).
  const canWriteTests = Boolean(user?.permissions.includes('tests:write'));

  return (
    <Stack gap={6}>
      <PageHeader title={`${greeting()}, ${firstName}`} />
      {/* The school's name and academic year are in the top bar. */}

      {error ? (
        <Card>
          <EmptyState
            title="Could not load your overview"
            description="Please check your connection and try again."
            action={<Button size="sm" onClick={() => void refetch()}>Retry</Button>}
          />
        </Card>
      ) : (
        <>
          <Columns xs={2} lg={4} gap={3}>
            <StatCard label="Students" icon={GraduationCap} variant={0} to="/students" loading={isLoading} value={summary?.counts.students} />
            <StatCard label="Teachers" icon={Users} variant={1} to="/teachers" loading={isLoading} value={summary?.counts.teachers} />
            <StatCard label="Classes" icon={School} variant={2} to="/classes" loading={isLoading} value={summary?.counts.classes} />
            <StatCard label="Subjects" icon={BookOpen} variant={3} to="/subjects" loading={isLoading} value={summary?.counts.subjects} />
          </Columns>
          {summary && <SetupChecklist counts={summary.counts} />}
          {canWriteTests && <MarksPendingCard />}
        </>
      )}
    </Stack>
  );
}

function TeacherDashboard() {
  const user = useAuthStore((s) => s.user);
  return (
    <Stack gap={6}>
      <PageHeader title={`${greeting()}, ${user?.name.split(' ')[0] ?? ''}`} />
      {/* The class cards first, then the table of what is waiting. */}
      <TeacherClasses />
      <MarksPendingCard />
    </Stack>
  );
}

function WelcomeDashboard() {
  const user = useAuthStore((s) => s.user);
  return (
    <Stack gap={6}>
      <PageHeader title={`${greeting()}, ${user?.name.split(' ')[0] ?? ''}`} />
      <Card>
        <EmptyState
          title="Your dashboard is on its way"
          description="Tests, results and leaderboards will appear here as they are released."
        />
      </Card>
    </Stack>
  );
}

/** Principals/admins see the school overview, teachers their own classes, students their own home. */
export default function DashboardPage() {
  const role = useAuthStore((s) => s.user?.role);
  if (role === Roles.Principal || role === Roles.SchoolAdmin) return <SchoolDashboard />;
  if (role === Roles.Teacher) return <TeacherDashboard />;
  if (role === Roles.Student) return <StudentHomePage />;
  return <WelcomeDashboard />;
}
