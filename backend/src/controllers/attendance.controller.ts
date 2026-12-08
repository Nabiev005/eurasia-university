import type { Request, Response } from 'express';
import { currentUser } from '../middleware/auth';
import { attendanceService } from '../services/attendance.service';
import { attendanceBulkSchema, attendanceListQuery } from '../validators/attendance.validator';

export const attendanceController = {
  async my(req: Request, res: Response) {
    res.json(await attendanceService.my(currentUser(req)));
  },
  async list(req: Request, res: Response) {
    res.json(await attendanceService.list(currentUser(req), attendanceListQuery.parse(req.query)));
  },
  async bulk(req: Request, res: Response) {
    res.json(await attendanceService.bulk(currentUser(req), attendanceBulkSchema.parse(req.body)));
  },
};
