import { z } from 'zod';
import { nullableString } from './common';

export const facultySchema = z.object({
  name: z.string().trim().min(2).max(160),
  code: z.string().trim().toUpperCase().min(2).max(16),
  description: nullableString,
  deanName: nullableString,
});

export const facultyUpdateSchema = facultySchema.partial();

export type FacultyInput = z.infer<typeof facultySchema>;
