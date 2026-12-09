import { ApplicationStatus } from '@prisma/client';
import { z } from 'zod';
import { nullableString, pagination } from './common';

export const applicationListQuery = z.object({
  status: z.nativeEnum(ApplicationStatus).optional(),
  ...pagination,
});

export const applicationUpdateSchema = z.object({
  status: z.nativeEnum(ApplicationStatus).optional(),
  note: nullableString,
});

export const auditListQuery = z.object({
  entity: z.string().trim().max(40).optional(),
  actorId: z.string().optional(),
  ...pagination,
  pageSize: z.coerce.number().int().min(1).max(100).default(50),
});

export type ApplicationListQuery = z.infer<typeof applicationListQuery>;
export type ApplicationUpdateInput = z.infer<typeof applicationUpdateSchema>;
