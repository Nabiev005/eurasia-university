import type { Request, Response } from 'express';
import { currentUser } from '../middleware/auth';
import { dashboardService } from '../services/dashboard.service';

export const dashboardController = {
  async get(req: Request, res: Response) {
    res.json(await dashboardService.get(currentUser(req)));
  },
};
