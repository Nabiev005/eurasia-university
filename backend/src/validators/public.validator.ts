import { z } from 'zod';
import { pagination } from './common';

export const publicNewsQuery = z.object({
  category: z.enum(['general', 'academic', 'events', 'sport', 'science']).optional(),
  ...pagination,
  pageSize: z.coerce.number().int().min(1).max(30).default(9),
});

export type PublicNewsQuery = z.infer<typeof publicNewsQuery>;
