import type { Role } from '@prisma/client';

/**
 * Системадагы бардык уруксаттар. Ар бир маршрут requirePermission() аркылуу
 * ушул тизмедеги уруксатты талап кылат. Фронтенд да ушул тизмени
 * /api/auth/me аркылуу алып, менюну жана баскычтарды көрсөтөт.
 */
export const PERMISSIONS = [
  'dashboard:view',
  'users:read',
  'users:manage',
  'faculties:read',
  'faculties:manage',
  'groups:read',
  'groups:manage',
  'schedule:read',
  'schedule:manage',
  'courses:read',
  'courses:manage',
  'grades:read_own',
  'grades:read_all',
  'grades:manage',
  'attendance:read_own',
  'attendance:read_all',
  'attendance:manage',
  'library:read',
  'library:manage',
  'news:read',
  'news:manage',
  'requests:create',
  'requests:read_own',
  'requests:manage',
  'applications:manage',
  'analytics:view',
  'system:manage',
] as const;

export type Permission = (typeof PERMISSIONS)[number];

/** Студентке гана тиешелүү ("өзүмдүн") уруксаттар — админге берилбейт. */
const STUDENT_ONLY: readonly Permission[] = ['grades:read_own', 'attendance:read_own', 'requests:create', 'requests:read_own'];

export const ROLE_PERMISSIONS: Record<Role, readonly Permission[]> = {
  ADMIN: PERMISSIONS.filter((p) => !STUDENT_ONLY.includes(p)),
  DEAN: [
    'dashboard:view',
    'users:read',
    'faculties:read',
    'groups:read',
    'groups:manage',
    'schedule:read',
    'schedule:manage',
    'courses:read',
    'courses:manage',
    'grades:read_all',
    'attendance:read_all',
    'library:read',
    'news:read',
    'news:manage',
    'requests:manage',
    'applications:manage',
    'analytics:view',
  ],
  TEACHER: [
    'dashboard:view',
    'faculties:read',
    'groups:read',
    'schedule:read',
    'courses:read',
    'courses:manage',
    'grades:read_all',
    'grades:manage',
    'attendance:read_all',
    'attendance:manage',
    'library:read',
    'news:read',
  ],
  STUDENT: [
    'dashboard:view',
    'faculties:read',
    'schedule:read',
    'courses:read',
    'grades:read_own',
    'attendance:read_own',
    'library:read',
    'news:read',
    'requests:create',
    'requests:read_own',
  ],
};

export function hasPermission(role: Role, permission: Permission): boolean {
  return ROLE_PERMISSIONS[role].includes(permission);
}

/** Окутуучулар өз предметтери менен гана иштейт; админ жана декан — баары менен. */
export function canManageAnyCourse(role: Role): boolean {
  return role === 'ADMIN' || role === 'DEAN';
}
