import { AttendanceStatus } from '@prisma/client';
import { z } from 'zod';
import { dateOnly } from './common';

export const attendanceListQuery = z.object({
  courseId: z.string().min(1),
  groupId: z.string().min(1),
  date: dateOnly,
});

export const attendanceBulkSchema = z.object({
  courseId: z.string().min(1),
  date: dateOnly,
  records: z
    .array(
      z.object({
        studentId: z.string().min(1),
        status: z.nativeEnum(AttendanceStatus),
        note: z.string().trim().max(200).nullish(),
      }),
    )
    .min(1)
    .max(200),
});

export type AttendanceListQuery = z.infer<typeof attendanceListQuery>;
export type AttendanceBulkInput = z.infer<typeof attendanceBulkSchema>;
