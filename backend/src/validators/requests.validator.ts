import { RequestStatus, RequestType } from '@prisma/client';
import { z } from 'zod';
import { nullableString } from './common';

export const requestCreateSchema = z.object({
  type: z.nativeEnum(RequestType),
  purpose: nullableString,
});

export const requestListQuery = z.object({
  status: z.nativeEnum(RequestStatus).optional(),
});

export const requestReviewSchema = z.object({
  status: z.enum(['APPROVED', 'REJECTED']),
  comment: nullableString,
});

export type RequestCreateInput = z.infer<typeof requestCreateSchema>;
export type RequestReviewInput = z.infer<typeof requestReviewSchema>;
