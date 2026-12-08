import { useCallback } from 'react';
import type { Permission } from '../services/types';
import { useAuth } from './useAuth';

/**
 * Уруксаттарды текшерүү. Уруксаттардын тизмеси серверден келет
 * (backend/src/config/permissions.ts) — фронтендде ролдор кайталанбайт.
 */
export function usePermissions() {
  const { user } = useAuth();

  /** Берилгендердин жок дегенде бири бар болсо true. */
  const can = useCallback(
    (...permissions: Permission[]) => Boolean(user && permissions.some((p) => user.permissions.includes(p))),
    [user],
  );

  return { can, role: user?.role ?? null };
}
