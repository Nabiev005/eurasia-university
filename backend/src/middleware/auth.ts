import type { NextFunction, Request, Response } from 'express';
import type { Role } from '@prisma/client';
import { prisma } from '../lib/prisma';
import { verifyToken } from '../utils/jwt';
import { AppError } from '../utils/AppError';

export interface AuthUser {
  id: string;
  role: Role;
  groupId: string | null;
  facultyId: string | null;
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

/** Bearer токенди текшерип, колдонуучуну req.user'ге жазат. */
export async function authenticate(req: Request, _res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) throw new AppError(401, 'UNAUTHORIZED');

  const payload = verifyToken(header.slice(7));
  if (!payload) throw new AppError(401, 'TOKEN_INVALID');

  const user = await prisma.user.findUnique({
    where: { id: payload.sub },
    select: { id: true, role: true, groupId: true, facultyId: true, isActive: true },
  });
  if (!user) throw new AppError(401, 'TOKEN_INVALID');
  if (!user.isActive) throw new AppError(403, 'ACCOUNT_DISABLED');

  req.user = { id: user.id, role: user.role, groupId: user.groupId, facultyId: user.facultyId };
  next();
}

/** authenticate'тен кийин колдонулат: req.user сөзсүз бар. */
export function currentUser(req: Request): AuthUser {
  if (!req.user) throw new AppError(401, 'UNAUTHORIZED');
  return req.user;
}
