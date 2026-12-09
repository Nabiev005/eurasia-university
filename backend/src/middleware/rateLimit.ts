import rateLimit, { type Options } from 'express-rate-limit';
import { resolveLang, t, type MessageKey } from '../i18n';

const handler =
  (code: MessageKey): Options['handler'] =>
  (req, res) => {
    const lang = resolveLang(req.headers['x-lang'] ?? req.headers['accept-language']);
    res.status(429).json({ error: { code, message: t(lang, code) } });
  };

/** Бардык API үчүн жалпы чектөө. */
export const apiLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 300,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  handler: handler('TOO_MANY_REQUESTS'),
});

/** Сырсөз тандоого (brute-force) каршы: 15 мүнөттө 10 ийгиликсиз аракет. */
export const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  skipSuccessfulRequests: true,
  handler: handler('TOO_MANY_LOGIN_ATTEMPTS'),
});

/** Абитуриенттин арызы: саатына 5 арыз (спамга каршы). */
export const applyLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 5,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  handler: handler('TOO_MANY_REQUESTS'),
});

/** Браузердин каталары: мүнөтүнө 10 (бир ката цикл менен базаны толтурбасын). */
export const clientErrorLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  handler: handler('TOO_MANY_REQUESTS'),
});
