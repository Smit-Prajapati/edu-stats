import { CalendarClock, ClipboardList, Gift, LayoutDashboard, Trophy } from 'lucide-react';
import type { NavItem } from './types';

/** A student sees their own home only: results, points and rewards. Nothing here is staff data. */
export const studentNavigation: NavItem[] = [
  { label: 'Home', to: '/', icon: LayoutDashboard, group: 'Overview' },
  { label: 'Upcoming tests', to: '/upcoming-tests', icon: CalendarClock, group: 'Learning' },
  { label: 'Results', to: '/results', icon: ClipboardList },
  { label: 'Points', to: '/my-points', icon: Trophy },
  { label: 'Rewards', to: '/my-rewards', icon: Gift },
];

/** The only paths a student may open; anything else sends them home (RequireAuth). */
export const STUDENT_PATHS: string[] = studentNavigation.map((item) => item.to);
