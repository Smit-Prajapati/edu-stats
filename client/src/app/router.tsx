import { createBrowserRouter } from 'react-router-dom';
import LoginPage from '@/pages/auth/LoginPage';
import RegisterPage from '@/pages/auth/RegisterPage';
import DashboardPage from '@/pages/dashboard/DashboardPage';
import NotFoundPage from '@/pages/NotFoundPage';
import { AuthLayout } from './layouts/AuthLayout';
import { DashboardLayout } from './layouts/DashboardLayout';
import { RequireAuth } from './RequireAuth';
import { Roles } from '@/types/auth';

/** Feature pages are code-split: each `lazy` import becomes its own chunk. */
const adminRoute = (path: string, load: () => Promise<{ default: React.ComponentType }>) => ({
  path,
  lazy: async () => ({ Component: (await load()).default }),
});

export const router = createBrowserRouter([
  {
    element: <AuthLayout />,
    children: [
      { path: '/login', element: <LoginPage /> },
      { path: '/register', element: <RegisterPage /> },
    ],
  },
  {
    // A smartboard account only ever sees this full-screen page (RequireAuth sends it here from everywhere else).
    element: <RequireAuth roles={[Roles.Display]} />,
    children: [adminRoute('/board', () => import('@/pages/board/BoardPage'))],
  },
  {
    element: <RequireAuth />,
    children: [
      {
        element: <DashboardLayout />,
        children: [
          { path: '/', element: <DashboardPage /> },
          {
            element: <RequireAuth roles={[Roles.SuperAdmin]} />,
            children: [adminRoute('/schools', () => import('@/pages/platform/SchoolsPage'))],
          },
          {
            element: <RequireAuth roles={[Roles.Principal, Roles.SchoolAdmin, Roles.Teacher]} />,
            children: [adminRoute('/classes/:classId', () => import('@/pages/classes/ClassDetailPage'))],
          },
          {
            element: <RequireAuth roles={[Roles.Principal, Roles.Teacher]} />,
            children: [
              adminRoute('/tests', () => import('@/pages/tests/TestsPage')),
              adminRoute('/tests/:id', () => import('@/pages/tests/TestDetailPage')),
            ],
          },
          {
            element: <RequireAuth roles={[Roles.Principal, Roles.SchoolAdmin, Roles.Teacher]} permission="points:view" />,
            children: [adminRoute('/points', () => import('@/pages/points/PointsPage'))],
          },
          {
            element: <RequireAuth roles={[Roles.Principal, Roles.SchoolAdmin]} permission="points:manage" />,
            children: [adminRoute('/points/rules', () => import('@/pages/points/PointRulesPage'))],
          },
          {
            element: <RequireAuth roles={[Roles.Student]} permission="me:view" />,
            children: [
              adminRoute('/upcoming-tests', () => import('@/pages/student/StudentUpcomingPage')),
              adminRoute('/results', () => import('@/pages/student/StudentResultsPage')),
              adminRoute('/my-points', () => import('@/pages/student/StudentPointsPage')),
              adminRoute('/my-rewards', () => import('@/pages/student/StudentRewardsPage')),
            ],
          },
          {
            element: <RequireAuth roles={[Roles.Principal, Roles.SchoolAdmin]} permission="rewards:manage" />,
            children: [adminRoute('/rewards', () => import('@/pages/rewards/RewardsPage'))],
          },
          {
            element: <RequireAuth roles={[Roles.Principal, Roles.SchoolAdmin, Roles.Teacher]} permission="rewards:approve" />,
            children: [adminRoute('/redemptions', () => import('@/pages/rewards/RedemptionsPage'))],
          },
          {
            element: <RequireAuth roles={[Roles.Principal, Roles.SchoolAdmin]} permission="board:manage" />,
            children: [adminRoute('/smartboards', () => import('@/pages/smartboards/SmartboardsPage'))],
          },
          {
            element: <RequireAuth roles={[Roles.Principal, Roles.SchoolAdmin]} />,
            children: [adminRoute('/activity', () => import('@/pages/activity/ActivityPage'))],
          },
          {
            // UI-level gate only; the API enforces authorization.
            element: <RequireAuth roles={[Roles.Principal, Roles.SchoolAdmin]} />,
            children: [
              adminRoute('/students', () => import('@/pages/students/StudentsPage')),
              adminRoute('/teachers', () => import('@/pages/teachers/TeachersPage')),
              adminRoute('/classes', () => import('@/pages/classes/ClassesPage')),
              adminRoute('/subjects', () => import('@/pages/subjects/SubjectsPage')),
              adminRoute('/promotion', () => import('@/pages/promotion/PromotionPage')),
            ],
          },
        ],
      },
    ],
  },
  { path: '*', element: <NotFoundPage /> },
]);
