import { LessonType } from '@prisma/client';
import { z } from 'zod';
import { nullableString, timeString } from './common';

export const scheduleListQuery = z.object({
  groupId: z.string().optional(),
  teacherId: z.string().optional(),
});

export const scheduleSchema = z
  .object({
    groupId: z.string().min(1),
    courseId: z.string().min(1),
    teacherId: nullableString,
    dayOfWeek: z.coerce.number().int().min(1).max(6),
    startTime: timeString,
    endTime: timeString,
    room: z.string().trim().min(1).max(40),
    type: z.nativeEnum(LessonType).default('LECTURE'),
  })
  .refine((v) => v.startTime < v.endTime, { path: ['endTime'], message: 'endTime > startTime' });

export const scheduleUpdateSchema = z.object({
  groupId: z.string().min(1).optional(),
  courseId: z.string().min(1).optional(),
  teacherId: nullableString,
  dayOfWeek: z.coerce.number().int().min(1).max(6).optional(),
  startTime: timeString.optional(),
  endTime: timeString.optional(),
  room: z.string().trim().min(1).max(40).optional(),
  type: z.nativeEnum(LessonType).optional(),
});

export type ScheduleListQuery = z.infer<typeof scheduleListQuery>;
export type ScheduleInput = z.infer<typeof scheduleSchema>;
export type ScheduleUpdateInput = z.infer<typeof scheduleUpdateSchema>;
