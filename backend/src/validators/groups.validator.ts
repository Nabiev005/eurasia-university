import { z } from 'zod';

export const groupListQuery = z.object({ facultyId: z.string().optional() });

export const groupSchema = z.object({
  name: z.string().trim().min(2).max(40),
  year: z.coerce.number().int().min(1).max(6),
  facultyId: z.string().min(1),
});

export const groupUpdateSchema = groupSchema.partial();

export type GroupInput = z.infer<typeof groupSchema>;
