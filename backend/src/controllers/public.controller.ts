import type { Request, Response } from 'express';
import { env } from '../config/env';
import { publicService } from '../services/public.service';
import { idParam } from '../validators/common';
import { errorLogService } from '../services/errorLog.service';
import { verifyToken } from '../utils/jwt';
import { applicationSchema, clientErrorSchema, publicNewsQuery } from '../validators/public.validator';

/** Ачык маалыматтарды браузер/CDN бир аз кэштей алат. */
const CACHE = 'public, max-age=60, stale-while-revalidate=300';

export const publicController = {
  /** Фронтенд үчүн ачык жөндөөлөр (Google Client ID купуя эмес). */
  config(_req: Request, res: Response) {
    res.set('Cache-Control', CACHE).json({ googleClientId: env.GOOGLE_CLIENT_ID ?? null });
  },
  async home(_req: Request, res: Response) {
    res.set('Cache-Control', CACHE).json(await publicService.home());
  },
  async listNews(req: Request, res: Response) {
    res.set('Cache-Control', CACHE).json(await publicService.listNews(publicNewsQuery.parse(req.query)));
  },
  async sitemap(_req: Request, res: Response) {
    const base = env.PUBLIC_APP_URL.replace(/\/+$/, '');
    res
      .set({ 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=3600' })
      .send(await publicService.sitemap(base));
  },
  async faculty(req: Request, res: Response) {
    res.set('Cache-Control', CACHE).json(await publicService.faculty(idParam.parse(req.params).id));
  },
  async faculties(_req: Request, res: Response) {
    res.set('Cache-Control', CACHE).json(await publicService.facultiesBrief());
  },
  async apply(req: Request, res: Response) {
    const data = applicationSchema.parse(req.body);
    // Бот тузакты толтурса — "ийгиликтүү" деп жооп беребиз, бирок эч нерсе сактабайбыз.
    if (data.website) return res.status(201).json({ ok: true });
    await publicService.apply(data);
    res.status(201).json({ ok: true });
  },
  /** Браузерде чыккан катаны журналга жазуу (өзүбүздүн мониторинг). */
  async clientError(req: Request, res: Response) {
    const data = clientErrorSchema.parse(req.body);
    const header = req.headers.authorization;
    const userId = header?.startsWith('Bearer ') ? verifyToken(header.slice(7))?.sub ?? null : null;
    await errorLogService.record({ source: 'client', ...data, userId, userAgent: req.headers['user-agent'] ?? null });
    res.status(204).end();
  },
  async getNews(req: Request, res: Response) {
    res.set('Cache-Control', CACHE).json(await publicService.getNews(idParam.parse(req.params).id));
  },
};
