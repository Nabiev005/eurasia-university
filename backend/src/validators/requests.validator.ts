import { RequestStatus } from '@prisma/client';
import { z } from 'zod';
import { nullableString } from './common';

/** Порталга жүктөлгөн сүрөт гана (кол жана мөөр тышкы сайттан алынбайт). */
const uploadRef = z.preprocess(
  (v) => (v === '' ? null : v),
  z.string().max(200).regex(/^\/api\/uploads\/[a-z0-9]+$/, 'URL').nullish(),
);

export const requestCreateSchema = z.object({
  templateId: z.string().min(1).max(64),
  purpose: z.preprocess((v) => (v === '' ? null : v), z.string().trim().max(300).nullish()),
});

export const requestListQuery = z.object({
  status: z.nativeEnum(RequestStatus).optional(),
});

export const requestReviewSchema = z.object({
  status: z.enum(['APPROVED', 'REJECTED']),
  comment: nullableString,
  /** Декан бекитээрдин алдында справканын текстин оңдой алат. */
  heading: z.string().trim().min(1).max(120).optional(),
  body: z.string().trim().min(1).max(5000).optional(),
});

export const templateSchema = z.object({
  title: z.string().trim().min(2).max(120),
  heading: z.string().trim().min(1).max(120).default('СПРАВКА'),
  body: z.string().trim().min(10).max(5000),
  isActive: z.boolean().default(true),
  sortOrder: z.coerce.number().int().min(0).max(10000).default(100),
});

export const signerSchema = z.object({
  position: z.preprocess((v) => (v === '' ? null : v), z.string().trim().max(200).nullish()),
  signatureUrl: uploadRef,
  stampUrl: uploadRef,
});

export type RequestCreateInput = z.infer<typeof requestCreateSchema>;
export type RequestReviewInput = z.infer<typeof requestReviewSchema>;
export type TemplateInput = z.infer<typeof templateSchema>;
export type SignerInput = z.infer<typeof signerSchema>;
