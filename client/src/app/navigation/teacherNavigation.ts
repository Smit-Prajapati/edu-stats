import { ClipboardList, Inbox, LayoutDashboard, Trophy } from 'lucide-react';
import type { NavItem } from './types';

export const teacherNavigation: NavItem[] = [
  { label: 'Dashboard', to: '/', icon: LayoutDashboard, group: 'Overview' },
  { label: 'Tests', to: '/tests', icon: ClipboardList, group: 'Learning' },
  { label: 'Points', to: '/points', icon: Trophy, permission: 'points:view' },
  { label: 'Requests', to: '/redemptions', icon: Inbox, permission: 'rewards:approve' },
];
