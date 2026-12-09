import { z } from 'zod';
import { nullableString, pagination } from './common';

export const publicNewsQuery = z.object({
  category: z.enum(['general', 'academic', 'events', 'sport', 'science']).optional(),
  ...pagination,
  pageSize: z.coerce.number().int().min(1).max(30).default(9),
});

export type PublicNewsQuery = z.infer<typeof publicNewsQuery>;

/** Абитуриенттин арызы. `website` — ботторго тузак (адам аны толтурбайт). */
export const applicationSchema = z.object({
  fullName: z.string().trim().min(3).max(150),
  phone: z
    .string()
    .trim()
    .min(6)
    .max(30)
    .regex(/^[+\d\s()-]+$/, 'phone'),
  email: z.preprocess((v) => (typeof v === 'string' ? v.trim().toLowerCase() || null : v), z.string().email().max(150).nullish()),
  facultyId: nullableString,
  program: z.preprocess((v) => (v === '' ? null : v), z.string().trim().max(150).nullish()),
  message: z.preprocess((v) => (v === '' ? null : v), z.string().trim().max(2000).nullish()),
  website: z.string().max(500).optional(),
});

export type ApplicationInput = z.infer<typeof applicationSchema>;

/** Браузердеги ката (мониторинг). */
export const clientErrorSchema = z.object({
  message: z.string().min(1).max(1000),
  stack: z.string().max(8000).nullish(),
  path: z.string().max(500).nullish(),
});
