import type { Request, Response } from 'express';
import { env } from '../config/env';
import { publicService } from '../services/public.service';
import { idParam } from '../validators/common';
import { publicNewsQuery } from '../validators/public.validator';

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
  async getNews(req: Request, res: Response) {
    res.set('Cache-Control', CACHE).json(await publicService.getNews(idParam.parse(req.params).id));
  },
};
