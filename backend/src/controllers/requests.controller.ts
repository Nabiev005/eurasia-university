import type { Request, Response } from 'express';
import { z } from 'zod';
import { hasPermission } from '../config/permissions';
import { currentUser } from '../middleware/auth';
import { requestsService } from '../services/requests.service';
import { idParam } from '../validators/common';
import { requestCreateSchema, requestListQuery, requestReviewSchema, signerSchema, templateSchema } from '../validators/requests.validator';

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
  async preview(req: Request, res: Response) {
    res.json(await requestsService.preview(idParam.parse(req.params).id));
  },
  async review(req: Request, res: Response) {
    res.json(await requestsService.review(idParam.parse(req.params).id, currentUser(req), requestReviewSchema.parse(req.body)));
  },
  async verify(req: Request, res: Response) {
    const { code } = z.object({ code: z.string().min(3).max(200) }).parse(req.params);
    res.json(await requestsService.verify(code));
  },

  /** Студент активдүүлөрүн гана көрөт; деканат жашырылгандарын да. */
  async templates(req: Request, res: Response) {
    res.json(await requestsService.templates(hasPermission(currentUser(req).role, 'requests:manage')));
  },
  async createTemplate(req: Request, res: Response) {
    res.status(201).json(await requestsService.createTemplate(templateSchema.parse(req.body)));
  },
  async updateTemplate(req: Request, res: Response) {
    res.json(await requestsService.updateTemplate(idParam.parse(req.params).id, templateSchema.parse(req.body)));
  },
  async deleteTemplate(req: Request, res: Response) {
    res.json(await requestsService.deleteTemplate(idParam.parse(req.params).id));
  },

  async signer(req: Request, res: Response) {
    res.json(await requestsService.getSigner(currentUser(req)));
  },
  async updateSigner(req: Request, res: Response) {
    res.json(await requestsService.updateSigner(currentUser(req), signerSchema.parse(req.body)));
  },
};
