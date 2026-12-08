import type { Request, Response } from 'express';
import { currentUser } from '../middleware/auth';
import { newsService } from '../services/news.service';
import { idParam } from '../validators/common';
import { newsListQuery, newsSchema, newsUpdateSchema } from '../validators/news.validator';

export const newsController = {
  async list(req: Request, res: Response) {
    res.json(await newsService.list(currentUser(req), newsListQuery.parse(req.query)));
  },
  async get(req: Request, res: Response) {
    res.json(await newsService.get(currentUser(req), idParam.parse(req.params).id));
  },
  async create(req: Request, res: Response) {
    res.status(201).json(await newsService.create(currentUser(req).id, newsSchema.parse(req.body)));
  },
  async update(req: Request, res: Response) {
    res.json(await newsService.update(idParam.parse(req.params).id, newsUpdateSchema.parse(req.body)));
  },
  async remove(req: Request, res: Response) {
    await newsService.remove(idParam.parse(req.params).id);
    res.status(204).end();
  },
};
