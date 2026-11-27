import { Building2, LayoutDashboard } from 'lucide-react';
import type { NavItem } from './types';

/** Platform administration. Individual student data is deliberately absent. */
export const superAdminNavigation: NavItem[] = [
  { label: 'Dashboard', to: '/', icon: LayoutDashboard },
  { label: 'Schools', to: '/schools', icon: Building2 },
];
