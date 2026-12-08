import { Role } from '@prisma/client';
import { z } from 'zod';
import { nullableString, pagination } from './common';

export const userListQuery = z.object({
  role: z.nativeEnum(Role).optional(),
  groupId: z.string().optional(),
  facultyId: z.string().optional(),
  q: z.string().trim().optional(),
  ...pagination,
});

/** Логин: латын тамгалары, сандар, чекит, сызыкча; кичине тамгага айланат. */
const loginField = z.preprocess(
  (v) => (typeof v === 'string' ? v.trim().toLowerCase() || null : v),
  z
    .string()
    .regex(/^[a-z0-9._-]{3,40}$/, 'Логин: 3–40 белги (a-z, 0-9, . _ -)')
    .nullish(),
);

const userBase = {
  email: z.preprocess((v) => (typeof v === 'string' ? v.trim().toLowerCase() || null : v), z.string().email().nullish()),
  login: loginField,
  // Түзүүдө логин берилсе милдеттүү; түзөтүүдө бош болсо сырсөз өзгөрбөйт.
  password: z.preprocess((v) => (v === '' ? undefined : v), z.string().min(8).max(128).optional()),
  firstName: z.string().trim().min(1).max(80),
  lastName: z.string().trim().min(1).max(80),
  middleName: nullableString,
  role: z.nativeEnum(Role),
  phone: nullableString,
  studentId: z.preprocess((v) => (typeof v === 'string' ? v.trim().toUpperCase() : v), nullableString),
  groupId: nullableString,
  facultyId: nullableString,
  isActive: z.boolean().optional(),
};

// Сырсөз жок: колдонуучу админ киргизген Google почтасы аркылуу гана кирет.
export const userCreateSchema = z.object(userBase);

export const userUpdateSchema = z.object(userBase).partial();

export type UserListQuery = z.infer<typeof userListQuery>;
export type UserCreateInput = z.infer<typeof userCreateSchema>;
export type UserUpdateInput = z.infer<typeof userUpdateSchema>;
