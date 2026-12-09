import jwt, { type SignOptions } from 'jsonwebtoken';
import type { Role } from '@prisma/client';
import { env } from '../config/env';

export interface TokenPayload {
  sub: string;
  role: Role;
}

export function signToken(payload: TokenPayload): string {
  return jwt.sign(payload, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN as SignOptions['expiresIn'],
  });
}

export function verifyToken(token: string): TokenPayload | null {
  try {
    const decoded = jwt.verify(token, env.JWT_SECRET);
    if (typeof decoded === 'string' || !decoded.sub) return null;
    // 2FA үчүн убактылуу токен кирүү токени катары колдонулбасын.
    if (decoded.purpose) return null;
    return { sub: String(decoded.sub), role: decoded.role as Role };
  } catch {
    return null;
  }
}

/** Сырсөз туура, бирок 2FA коду али киргизиле элек: 5 мүнөттүк убактылуу токен. */
export function signMfaToken(userId: string): string {
  return jwt.sign({ sub: userId, purpose: 'mfa' }, env.JWT_SECRET, { expiresIn: '5m' });
}

export function verifyMfaToken(token: string): string | null {
  try {
    const decoded = jwt.verify(token, env.JWT_SECRET);
    if (typeof decoded === 'string' || decoded.purpose !== 'mfa' || !decoded.sub) return null;
    return String(decoded.sub);
  } catch {
    return null;
  }
}
