import type { Request, Response } from 'express';
import { z } from 'zod';
import { currentUser } from '../middleware/auth';
import { coursesService } from '../services/courses.service';
import { idParam } from '../validators/common';
import { courseListQuery, courseSchema, courseUpdateSchema, materialSchema } from '../validators/courses.validator';

const materialParams = z.object({ id: z.string().min(1), materialId: z.string().min(1) });

export const coursesController = {
  async list(req: Request, res: Response) {
    res.json(await coursesService.list(currentUser(req), courseListQuery.parse(req.query)));
  },
  async get(req: Request, res: Response) {
    res.json(await coursesService.get(currentUser(req), idParam.parse(req.params).id));
  },
  async create(req: Request, res: Response) {
    res.status(201).json(await coursesService.create(courseSchema.parse(req.body)));
  },
  async update(req: Request, res: Response) {
    res.json(await coursesService.update(idParam.parse(req.params).id, courseUpdateSchema.parse(req.body)));
  },
  async remove(req: Request, res: Response) {
    await coursesService.remove(idParam.parse(req.params).id);
    res.status(204).end();
  },
  async addMaterial(req: Request, res: Response) {
    const { id } = idParam.parse(req.params);
    res.status(201).json(await coursesService.addMaterial(currentUser(req), id, materialSchema.parse(req.body)));
  },
  async removeMaterial(req: Request, res: Response) {
    const { id, materialId } = materialParams.parse(req.params);
    await coursesService.removeMaterial(currentUser(req), id, materialId);
    res.status(204).end();
  },
};
