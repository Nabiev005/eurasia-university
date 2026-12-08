import crypto from 'node:crypto';
import { env } from '../config/env';

/**
 * Справканын QR-коду үчүн жасалма кылууга мүмкүн болбогон код:
 *   <requestId>.<HMAC-SHA256(requestId) биринчи 16 белгиси>
 * Код базада да сакталат, бирок кол тамга ачкычсыз жаңы код түзүүгө жол бербейт.
 */
function sign(requestId: string): string {
  return crypto.createHmac('sha256', env.QR_SECRET).update(requestId).digest('base64url').slice(0, 16);
}

export function createVerificationCode(requestId: string): string {
  return `${requestId}.${sign(requestId)}`;
}

/** Код туура болсо requestId кайтарат, болбосо null. */
export function parseVerificationCode(code: string): string | null {
  const [requestId, signature] = code.split('.');
  if (!requestId || !signature) return null;
  const expected = Buffer.from(sign(requestId));
  const actual = Buffer.from(signature);
  if (expected.length !== actual.length) return null;
  return crypto.timingSafeEqual(expected, actual) ? requestId : null;
}

export function buildVerifyUrl(code: string): string {
  return `${env.PUBLIC_APP_URL.replace(/\/$/, '')}/verify/${encodeURIComponent(code)}`;
}
