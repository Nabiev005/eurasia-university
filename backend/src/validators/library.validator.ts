import { z } from 'zod';
import { imageRef, nullableString } from './common';

export const bookListQuery = z.object({
  q: z.string().trim().optional(),
  category: z.string().trim().optional(),
});

export const bookSchema = z.object({
  title: z.string().trim().min(1).max(250),
  author: z.string().trim().min(1).max(200),
  year: z.preprocess((v) => (v === '' || v == null ? null : v), z.coerce.number().int().min(1000).max(2100).nullable()),
  category: z.string().trim().min(1).max(60),
  isbn: nullableString,
  description: nullableString,
  fileUrl: z.preprocess((v) => (v === '' ? null : v), z.string().url().nullish()),
  coverUrl: imageRef,
  coverColor: z.preprocess((v) => (v === '' ? null : v), z.string().regex(/^#[0-9a-fA-F]{6}$/).nullish()),
});

export const bookUpdateSchema = bookSchema.partial();

export type BookListQuery = z.infer<typeof bookListQuery>;
export type BookInput = z.infer<typeof bookSchema>;
