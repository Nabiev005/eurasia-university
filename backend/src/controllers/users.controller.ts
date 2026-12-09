import type { Request, Response } from 'express';
import { currentUser } from '../middleware/auth';
import { usersService } from '../services/users.service';
import { idParam } from '../validators/common';
import { userBulkSchema, userCreateSchema, userListQuery, userUpdateSchema } from '../validators/users.validator';

export const usersController = {
  async list(req: Request, res: Response) {
    res.json(await usersService.list(userListQuery.parse(req.query)));
  },
  async create(req: Request, res: Response) {
    res.status(201).json(await usersService.create(userCreateSchema.parse(req.body)));
  },
  async update(req: Request, res: Response) {
    const { id } = idParam.parse(req.params);
    res.json(await usersService.update(id, userUpdateSchema.parse(req.body), currentUser(req).id));
  },
  async bulk(req: Request, res: Response) {
    const result = await usersService.bulkCreate(userBulkSchema.parse(req.body));
    res.json(result);
  },
  async resetPassword(req: Request, res: Response) {
    const { id } = idParam.parse(req.params);
    res.json(await usersService.resetPassword(id));
  },
  async resetTotp(req: Request, res: Response) {
    const { id } = idParam.parse(req.params);
    await usersService.resetTotp(id);
    res.status(204).end();
  },
  async remove(req: Request, res: Response) {
    const { id } = idParam.parse(req.params);
    await usersService.remove(id, currentUser(req).id);
    res.status(204).end();
  },
};
