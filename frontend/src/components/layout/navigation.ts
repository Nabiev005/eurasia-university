import {
  BarChart3,
  BookOpen,
  CalendarDays,
  ClipboardCheck,
  FileCheck2,
  GraduationCap,
  LayoutDashboard,
  Library,
  Newspaper,
  Settings2,
  type LucideIcon,
} from 'lucide-react';
import type { Permission } from '../../services/types';

export interface NavItem {
  to: string;
  labelKey: string;
  icon: LucideIcon;
  /** Жок дегенде бири болушу керек. */
  permissions: Permission[];
}

export interface NavSection {
  titleKey: string;
  items: NavItem[];
}

export const NAVIGATION: NavSection[] = [
  {
    titleKey: 'nav.main',
    items: [
      { to: '/dashboard', labelKey: 'nav.dashboard', icon: LayoutDashboard, permissions: ['dashboard:view'] },
      { to: '/news', labelKey: 'nav.news', icon: Newspaper, permissions: ['news:read'] },
    ],
  },
  {
    titleKey: 'nav.study',
    items: [
      { to: '/schedule', labelKey: 'nav.schedule', icon: CalendarDays, permissions: ['schedule:read'] },
      { to: '/grades', labelKey: 'nav.grades', icon: GraduationCap, permissions: ['grades:read_own', 'grades:read_all'] },
      { to: '/courses', labelKey: 'nav.courses', icon: BookOpen, permissions: ['courses:read'] },
      { to: '/attendance', labelKey: 'nav.attendance', icon: ClipboardCheck, permissions: ['attendance:read_own', 'attendance:read_all'] },
      { to: '/analytics', labelKey: 'nav.analytics', icon: BarChart3, permissions: ['analytics:view'] },
    ],
  },
  {
    titleKey: 'nav.services',
    items: [
      { to: '/library', labelKey: 'nav.library', icon: Library, permissions: ['library:read'] },
      { to: '/requests', labelKey: 'nav.requests', icon: FileCheck2, permissions: ['requests:create', 'requests:manage'] },
      { to: '/admin', labelKey: 'nav.admin', icon: Settings2, permissions: ['users:read', 'groups:manage', 'faculties:manage', 'applications:manage', 'system:manage'] },
    ],
  },
];
