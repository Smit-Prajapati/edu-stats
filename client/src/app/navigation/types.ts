import type { LucideIcon } from 'lucide-react';

export interface NavItem {
  label: string;
  to: string;
  icon: LucideIcon;
  /** Only shown to users holding this permission (UI convenience; the API enforces it). */
  permission?: string;
  /** A small heading above this entry and the ones after it, until the next entry that names another group. */
  group?: string;
}
