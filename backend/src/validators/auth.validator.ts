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
