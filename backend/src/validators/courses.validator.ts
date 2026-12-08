import { z } from 'zod';
import { nullableString } from './common';

export const courseListQuery = z.object({
  facultyId: z.string().optional(),
  groupId: z.string().optional(),
});

export const courseSchema = z.object({
  name: z.string().trim().min(2).max(160),
  code: z.string().trim().toUpperCase().min(2).max(20),
  credits: z.coerce.number().int().min(1).max(12),
  semester: z.coerce.number().int().min(1).max(12),
  description: nullableString,
  facultyId: nullableString,
  teacherId: nullableString,
  groupIds: z.array(z.string()).default([]),
});

export const courseUpdateSchema = courseSchema.partial();

export const materialSchema = z.object({
  title: z.string().trim().min(2).max(200),
  type: z.enum(['LECTURE', 'ASSIGNMENT', 'LINK', 'FILE']).default('LECTURE'),
  url: z.preprocess((v) => (v === '' ? null : v), z.string().url().nullish()),
  description: nullableString,
});

export type CourseListQuery = z.infer<typeof courseListQuery>;
export type CourseInput = z.infer<typeof courseSchema>;
export type CourseUpdateInput = z.infer<typeof courseUpdateSchema>;
export type MaterialInput = z.infer<typeof materialSchema>;
