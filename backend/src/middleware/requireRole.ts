import type { NextFunction, Request, Response } from 'express';
import type { Role } from '@prisma/client';
import { hasPermission, type Permission } from '../config/permissions';
import { AppError } from '../utils/AppError';

/** Берилген уруксаттардын жок дегенде бирөөсү болушу керек. */
export function requirePermission(...permissions: Permission[]) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) throw new AppError(401, 'UNAUTHORIZED');
    const allowed = permissions.some((p) => hasPermission(req.user!.role, p));
    if (!allowed) throw new AppError(403, 'FORBIDDEN');
    next();
  };
}

/** Роль боюнча түз текшерүү (сейрек колдонулат — уруксаттарды артык көрүңүз). */
export function requireRole(...roles: Role[]) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) throw new AppError(401, 'UNAUTHORIZED');
    if (!roles.includes(req.user.role)) throw new AppError(403, 'FORBIDDEN');
    next();
  };
}
