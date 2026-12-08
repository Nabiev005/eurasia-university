import type { Request, Response } from 'express';
import { currentUser } from '../middleware/auth';
import { gradesService } from '../services/grades.service';
import { gradeUpsertSchema, gradesListQuery } from '../validators/grades.validator';

export const gradesController = {
  async my(req: Request, res: Response) {
    res.json(await gradesService.my(currentUser(req)));
  },
  async list(req: Request, res: Response) {
    res.json(await gradesService.list(currentUser(req), gradesListQuery.parse(req.query)));
  },
  async upsert(req: Request, res: Response) {
    res.json(await gradesService.upsert(currentUser(req), gradeUpsertSchema.parse(req.body)));
  },
};
