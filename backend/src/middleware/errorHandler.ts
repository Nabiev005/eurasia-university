import type { NextFunction, Request, Response } from 'express';
import { Prisma } from '@prisma/client';
import { ZodError } from 'zod';
import { resolveLang, t, type MessageKey } from '../i18n';
import { errorLogService } from '../services/errorLog.service';
import { AppError } from '../utils/AppError';
import { background } from '../utils/background';

function send(req: Request, res: Response, status: number, code: MessageKey, details?: unknown) {
  const lang = resolveLang(req.headers['x-lang'] ?? req.headers['accept-language']);
  res.status(status).json({ error: { code, message: t(lang, code), ...(details ? { details } : {}) } });
}

export function notFoundHandler(req: Request, res: Response) {
  send(req, res, 404, 'ROUTE_NOT_FOUND');
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars
export function errorHandler(err: unknown, req: Request, res: Response, _next: NextFunction) {
  if (err instanceof AppError) return send(req, res, err.status, err.code);

  if (err instanceof ZodError) {
    const details = err.issues.map((i) => ({ path: i.path.join('.'), message: i.message }));
    return send(req, res, 400, 'VALIDATION_ERROR', details);
  }

  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === 'P2002') return send(req, res, 409, 'CONFLICT');
    if (err.code === 'P2025') return send(req, res, 404, 'NOT_FOUND');
    if (err.code === 'P2003') return send(req, res, 409, 'HAS_DEPENDENCIES');
  }

  // FK RESTRICT (23001) / FK бузулушу (23503) Prisma'дан "белгисиз" ката катары келет.
  if (err instanceof Prisma.PrismaClientUnknownRequestError && /\b(23001|23503)\b|violates (RESTRICT|foreign key)/.test(err.message)) {
    return send(req, res, 409, 'HAS_DEPENDENCIES');
  }

  // База жеткиликсиз (туура эмес DATABASE_URL, сырсөз, сервер өчүк).
  if (err instanceof Prisma.PrismaClientInitializationError) {
    console.error('[db]', err.message);
    return send(req, res, 503, 'DB_UNAVAILABLE');
  }

  if (typeof err === 'object' && err && (err as { type?: string }).type === 'entity.parse.failed') {
    return send(req, res, 400, 'VALIDATION_ERROR');
  }

  if (typeof err === 'object' && err && (err as { type?: string }).type === 'entity.too.large') {
    return send(req, res, 413, 'UPLOAD_TOO_LARGE');
  }

  console.error('[error]', err);
  // Күтүлбөгөн катаны журналга жазабыз (админ «Каталар» бөлүмүнөн көрөт).
  const e = err instanceof Error ? err : new Error(String(err));
  background(
    errorLogService.record({
      source: 'server',
      message: e.message,
      stack: e.stack,
      path: `${req.method} ${req.originalUrl.split('?')[0]}`,
      userId: req.user?.id ?? null,
      userAgent: req.headers['user-agent'] ?? null,
    }),
  );
  send(req, res, 500, 'INTERNAL_ERROR');
}
