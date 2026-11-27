import { BookOpen, ClipboardList, GraduationCap, Gift, History, Inbox, CalendarRange, LayoutDashboard, School, Trophy, Tv, Users } from 'lucide-react';
import type { NavItem } from './types';

/** Super admin, principal and school admin. Ordered like the setup flow: teachers → classes → subjects → students. */
export const adminNavigation: NavItem[] = [
  { label: 'Dashboard', to: '/', icon: LayoutDashboard, group: 'Overview' },
  { label: 'Teachers', to: '/teachers', icon: Users, group: 'School' },
  { label: 'Classes', to: '/classes', icon: School },
  { label: 'Subjects', to: '/subjects', icon: BookOpen },
  { label: 'Students', to: '/students', icon: GraduationCap },
  { label: 'Smartboards', to: '/smartboards', icon: Tv, permission: 'board:manage' },
  { label: 'Tests', to: '/tests', icon: ClipboardList, group: 'Learning', permission: 'tests:write' },
  { label: 'Points', to: '/points', icon: Trophy, permission: 'points:view' },
  { label: 'Rewards', to: '/rewards', icon: Gift, permission: 'rewards:manage' },
  { label: 'Requests', to: '/redemptions', icon: Inbox, permission: 'rewards:approve' },
  { label: 'Year-end', to: '/promotion', icon: CalendarRange, group: 'Manage', permission: 'academics:manage' },
  { label: 'Activity', to: '/activity', icon: History, permission: 'audit:view' },
];
