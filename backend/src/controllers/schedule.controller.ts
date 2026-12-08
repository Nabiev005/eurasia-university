import type { Request, Response } from 'express';
import { currentUser } from '../middleware/auth';
import { scheduleService } from '../services/schedule.service';
import { idParam } from '../validators/common';
import { scheduleListQuery, scheduleSchema, scheduleUpdateSchema } from '../validators/schedule.validator';

export const scheduleController = {
  async list(req: Request, res: Response) {
    res.json(await scheduleService.list(currentUser(req), scheduleListQuery.parse(req.query)));
  },
  async create(req: Request, res: Response) {
    res.status(201).json(await scheduleService.create(scheduleSchema.parse(req.body)));
  },
  async update(req: Request, res: Response) {
    res.json(await scheduleService.update(idParam.parse(req.params).id, scheduleUpdateSchema.parse(req.body)));
  },
  async remove(req: Request, res: Response) {
    await scheduleService.remove(idParam.parse(req.params).id);
    res.status(204).end();
  },
};
