import 'dotenv/config';
import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().int().positive().default(4000),
  DATABASE_URL: z.string().min(1, 'DATABASE_URL талап кылынат'),
  JWT_SECRET: z.string().min(16, 'JWT_SECRET кеминде 16 белгиден турушу керек'),
  JWT_EXPIRES_IN: z.string().default('7d'),
  QR_SECRET: z.string().optional(),
  CORS_ORIGIN: z.string().default('*'),
  PUBLIC_APP_URL: z.string().default('http://localhost:5173'),
  // Google Cloud Console → Credentials → OAuth client ID (Web application)
  GOOGLE_CLIENT_ID: z.string().trim().optional(),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('❌ Туура эмес айлана-чөйрө өзгөрмөлөрү:', parsed.error.flatten().fieldErrors);
  throw new Error('Invalid environment variables');
}

export const env = {
  ...parsed.data,
  QR_SECRET: parsed.data.QR_SECRET || parsed.data.JWT_SECRET,
  GOOGLE_CLIENT_ID: parsed.data.GOOGLE_CLIENT_ID || undefined,
  isProd: parsed.data.NODE_ENV === 'production',
};
