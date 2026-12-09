import type { Request, Response } from 'express';
import { currentUser } from '../middleware/auth';
import { notificationsService } from '../services/notifications.service';
import { idParam } from '../validators/common';

export const notificationsController = {
  async list(req: Request, res: Response) {
    res.set('Cache-Control', 'no-store').json(await notificationsService.list(currentUser(req).id));
  },
  async read(req: Request, res: Response) {
    await notificationsService.markRead(currentUser(req).id, idParam.parse(req.params).id);
    res.status(204).end();
  },
  async readAll(req: Request, res: Response) {
    await notificationsService.markAllRead(currentUser(req).id);
    res.status(204).end();
  },
};
