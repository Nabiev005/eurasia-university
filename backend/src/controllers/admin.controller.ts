import type { Request, Response } from 'express';
import { currentUser } from '../middleware/auth';
import { analyticsService } from '../services/analytics.service';
import { applicationsService } from '../services/applications.service';
import { auditService } from '../services/audit.service';
import { errorLogService } from '../services/errorLog.service';
import { notificationsService } from '../services/notifications.service';
import { uploadsService } from '../services/uploads.service';
import { applicationListQuery, applicationUpdateSchema, auditListQuery } from '../validators/applications.validator';
import { idParam, pagination } from '../validators/common';
import { z } from 'zod';

const pageQuery = z.object({ ...pagination, pageSize: z.coerce.number().int().min(1).max(100).default(50) });

export const adminController = {
  /* Абитуриенттердин арыздары */
  async applications(req: Request, res: Response) {
    res.json(await applicationsService.list(applicationListQuery.parse(req.query)));
  },
  async updateApplication(req: Request, res: Response) {
    res.json(await applicationsService.update(idParam.parse(req.params).id, applicationUpdateSchema.parse(req.body)));
  },
  async removeApplication(req: Request, res: Response) {
    await applicationsService.remove(idParam.parse(req.params).id);
    res.status(204).end();
  },

  /* Аналитика */
  async analytics(req: Request, res: Response) {
    res.json(await analyticsService.overview(currentUser(req)));
  },

  /* Аракеттердин журналы */
  async audit(req: Request, res: Response) {
    res.json(await auditService.list(auditListQuery.parse(req.query)));
  },

  /* Каталар */
  async errors(req: Request, res: Response) {
    const { page, pageSize } = pageQuery.parse(req.query);
    res.json(await errorLogService.list(page, pageSize));
  },
  async clearErrors(_req: Request, res: Response) {
    await errorLogService.clear();
    res.status(204).end();
  },

  /** Кол менен тазалоо: колдонулбаган сүрөттөр жана эски билдирүүлөр. */
  async cleanup(_req: Request, res: Response) {
    const [uploads, notifications] = await Promise.all([uploadsService.sweepOrphans(true), notificationsService.cleanup()]);
    res.json({ uploads, notifications: notifications.count });
  },
};
