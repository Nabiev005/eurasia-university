import type { Request, Response } from 'express';
import { libraryService } from '../services/library.service';
import { idParam } from '../validators/common';
import { bookListQuery, bookSchema, bookUpdateSchema } from '../validators/library.validator';

export const libraryController = {
  async list(req: Request, res: Response) {
    res.json(await libraryService.list(bookListQuery.parse(req.query)));
  },
  async create(req: Request, res: Response) {
    res.status(201).json(await libraryService.create(bookSchema.parse(req.body)));
  },
  async update(req: Request, res: Response) {
    res.json(await libraryService.update(idParam.parse(req.params).id, bookUpdateSchema.parse(req.body)));
  },
  async remove(req: Request, res: Response) {
    await libraryService.remove(idParam.parse(req.params).id);
    res.status(204).end();
  },
};
