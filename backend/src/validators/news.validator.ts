import { z } from 'zod';
import { imageRef, nullableString, pagination } from './common';

export const newsListQuery = z.object({
  category: z.string().trim().optional(),
  ...pagination,
  pageSize: z.coerce.number().int().min(1).max(50).default(12),
});

export const newsSchema = z.object({
  title: z.string().trim().min(3).max(200),
  summary: z.string().trim().min(3).max(400),
  content: z.string().trim().min(3).max(20000),
  category: z.enum(['general', 'academic', 'events', 'sport', 'science']).default('general'),
  imageUrl: imageRef,
  /** Галерея: кошумча сүрөттөр */
  images: z.array(imageRef.pipe(z.string())).max(12).default([]),
  /** Эң өйдөгө бекитүү */
  pinned: z.boolean().default(false),
  /** Пландалган жарыялоо (бош — дароо) */
  publishAt: z.preprocess((v) => (v === '' ? null : v), z.coerce.date().nullish()),
  /** Иш-чаралар үчүн гана: качан жана кайда өтөт. */
  eventDate: z.preprocess((v) => (v === '' ? null : v), z.coerce.date().nullish()),
  location: nullableString,
  published: z.boolean().default(true),
});

export const newsUpdateSchema = newsSchema.partial();

export type NewsListQuery = z.infer<typeof newsListQuery>;
export type NewsInput = z.infer<typeof newsSchema>;
