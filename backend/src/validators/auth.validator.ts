import { z } from 'zod';

export const googleLoginSchema = z.object({
  credential: z.string().min(20).max(4096),
});

export const loginSchema = z.object({
  login: z.string().trim().toLowerCase().min(1).max(120),
  password: z.string().min(1).max(128),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1).max(128),
  newPassword: z.string().min(8).max(128),
});

const totpCodeField = z.string().trim().regex(/^\d{3}\s?\d{3}$/, '6 digits');

export const mfaVerifySchema = z.object({
  mfaToken: z.string().min(20).max(2048),
  code: totpCodeField,
});

export const totpCodeSchema = z.object({ code: totpCodeField });
