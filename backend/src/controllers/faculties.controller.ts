import type { Request, Response } from 'express';
import { facultiesService } from '../services/faculties.service';
import { idParam } from '../validators/common';
import { facultySchema, facultyUpdateSchema } from '../validators/faculties.validator';

export const facultiesController = {
  async list(_req: Request, res: Response) {
    res.json(await facultiesService.list());
  },
  async get(req: Request, res: Response) {
    res.json(await facultiesService.get(idParam.parse(req.params).id));
  },
  async create(req: Request, res: Response) {
    res.status(201).json(await facultiesService.create(facultySchema.parse(req.body)));
  },
  async update(req: Request, res: Response) {
    res.json(await facultiesService.update(idParam.parse(req.params).id, facultyUpdateSchema.parse(req.body)));
  },
  async remove(req: Request, res: Response) {
    await facultiesService.remove(idParam.parse(req.params).id);
    res.status(204).end();
  },
};
