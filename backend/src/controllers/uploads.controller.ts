import type { Request, Response } from 'express';
import { currentUser } from '../middleware/auth';
import { uploadsService } from '../services/uploads.service';
import { background } from '../utils/background';
import { idParam } from '../validators/common';

export const uploadsController = {
  async create(req: Request, res: Response) {
    res.status(201).json(await uploadsService.create(req.body, currentUser(req).id));
    // Колдонулбай калган эски сүрөттөрдү фондо тазалайт.
    background(uploadsService.sweepOrphans());
  },

  async get(req: Request, res: Response) {
    const file = await uploadsService.get(idParam.parse(req.params).id);
    res
      .set({
        'Content-Type': file.mime,
        // Файлдын мазмуну эч качан өзгөрбөйт — браузер/CDN бир жылга сактайт.
        'Cache-Control': 'public, max-age=31536000, immutable',
        'Content-Security-Policy': "default-src 'none'",
      })
      .send(Buffer.from(file.data));
  },
};
