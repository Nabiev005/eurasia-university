import type { NextFunction, Request, Response } from 'express';
import { auditService } from '../services/audit.service';
import { background } from '../utils/background';

const ACTIONS: Record<string, string> = { POST: 'CREATE', PUT: 'UPDATE', PATCH: 'UPDATE', DELETE: 'DELETE' };
/** cuid сыяктуу идентификатор (create-admin ж.б. сөздөрдөн айырмалоо үчүн). */
const isId = (s: string) => /^c[a-z0-9]{20,}$/.test(s);

/** Журналга жазылбай турган маршруттар (өтө көп же маанисиз). */
const SKIP = [/^\/notifications/, /^\/uploads/, /^\/auth\/2fa\/setup/];

/**
 * Өзгөртүүчү сурамдарды (POST/PUT/PATCH/DELETE) ийгиликтүү бүткөндөн кийин
 * журналга жазат: ким, кайсы маршрут, кайсы жазуу. Сурамдын денеси жазылбайт —
 * ошондуктан сырсөздөр журналга түшпөйт.
 */
export function auditTrail(req: Request, res: Response, next: NextFunction) {
  const action = ACTIONS[req.method];
  if (!action || SKIP.some((r) => r.test(req.path))) return next();

  res.on('finish', () => {
    if (res.statusCode >= 400) return;
    // /users/<id>/reset-password → entity=users, entityId=<id>, action=RESET-PASSWORD
    const [entity = 'unknown', ...rest] = req.path.split('/').filter(Boolean);
    const entityId = rest.find(isId) ?? null;
    const sub = rest.filter((s) => !isId(s)).join(':');
    background(
      auditService.record({
        actorId: req.user?.id ?? null,
        action: sub ? sub.toUpperCase() : action,
        entity,
        entityId,
        method: req.method,
        path: req.originalUrl.split('?')[0].slice(0, 300),
        status: res.statusCode,
        ip: req.ip ?? null,
      }),
    );
  });
  next();
}
