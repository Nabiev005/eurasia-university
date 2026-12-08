import type { Request, Response } from 'express';
import { groupsService } from '../services/groups.service';
import { idParam } from '../validators/common';
import { groupListQuery, groupSchema, groupUpdateSchema } from '../validators/groups.validator';

export const groupsController = {
  async list(req: Request, res: Response) {
    res.json(await groupsService.list(groupListQuery.parse(req.query).facultyId));
  },
  async students(req: Request, res: Response) {
    res.json(await groupsService.students(idParam.parse(req.params).id));
  },
  async create(req: Request, res: Response) {
    res.status(201).json(await groupsService.create(groupSchema.parse(req.body)));
  },
  async update(req: Request, res: Response) {
    res.json(await groupsService.update(idParam.parse(req.params).id, groupUpdateSchema.parse(req.body)));
  },
  async remove(req: Request, res: Response) {
    await groupsService.remove(idParam.parse(req.params).id);
    res.status(204).end();
  },
};
