import { z } from 'zod';
import { MODULE_MAX } from '../utils/gpaCalculator';

export const gradesListQuery = z.object({
  courseId: z.string().min(1),
  groupId: z.string().min(1),
});

export const gradeUpsertSchema = z.object({
  studentId: z.string().min(1),
  courseId: z.string().min(1),
  module1: z.coerce.number().min(0).max(MODULE_MAX.module1),
  module2: z.coerce.number().min(0).max(MODULE_MAX.module2),
  exam: z.coerce.number().min(0).max(MODULE_MAX.exam),
});

export type GradesListQuery = z.infer<typeof gradesListQuery>;
export type GradeUpsertInput = z.infer<typeof gradeUpsertSchema>;
