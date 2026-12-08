import { z } from 'zod';

/** Формадан келген бош сапты null'га айлантат. */
export const nullableString = z.preprocess((v) => (v === '' ? null : v), z.string().trim().nullish());

/** Сүрөт: тышкы https шилтеме же порталга жүктөлгөн файл (/api/uploads/<id>). */
export const imageRef = z.preprocess(
  (v) => (v === '' ? null : v),
  z
    .string()
    .max(2000)
    .refine((v) => /^\/api\/uploads\/[a-z0-9]+$/.test(v) || /^https?:\/\//.test(v), 'URL')
    .nullish(),
);

export const idParam = z.object({ id: z.string().min(1) });

export const pagination = {
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
};

export const timeString = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'HH:MM');

/** "YYYY-MM-DD" → UTC түн жарымы (Postgres DATE менен дал келет). */
export const dateOnly = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'YYYY-MM-DD')
  .transform((v) => new Date(`${v}T00:00:00.000Z`));
