import type { Request, Response } from 'express';
import { z } from 'zod';
import { currentUser } from '../middleware/auth';
import { requestsService } from '../services/requests.service';
import { idParam } from '../validators/common';
import { requestCreateSchema, requestListQuery, requestReviewSchema } from '../validators/requests.validator';

export const requestsController = {
  async create(req: Request, res: Response) {
    res.status(201).json(await requestsService.create(currentUser(req), requestCreateSchema.parse(req.body)));
  },
  async my(req: Request, res: Response) {
    res.json(await requestsService.my(currentUser(req)));
  },
  async list(req: Request, res: Response) {
    res.json(await requestsService.list(requestListQuery.parse(req.query).status));
  },
  async review(req: Request, res: Response) {
    res.json(await requestsService.review(idParam.parse(req.params).id, requestReviewSchema.parse(req.body)));
  },
  async verify(req: Request, res: Response) {
    const { code } = z.object({ code: z.string().min(3).max(200) }).parse(req.params);
    res.json(await requestsService.verify(code));
  },
};
