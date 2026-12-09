import type { Role } from '@prisma/client';
import { OAuth2Client } from 'google-auth-library';
import { env } from '../config/env';
import { ROLE_PERMISSIONS } from '../config/permissions';
import { prisma } from '../lib/prisma';
import { AppError } from '../utils/AppError';
import { signMfaToken, signToken, verifyMfaToken } from '../utils/jwt';
import { hashPassword, verifyPassword } from '../utils/password';
import { generateTotpSecret, otpauthUrl, verifyTotp } from '../utils/totp';
import { userPublicSelect } from './users.service';

const google = new OAuth2Client();

async function profile(userId: string) {
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { ...userPublicSelect, totpEnabled: true } });
  if (!user) throw new AppError(401, 'TOKEN_INVALID');
  return { ...user, permissions: ROLE_PERMISSIONS[user.role] };
}

export type LoginResult =
  | { token: string; user: Awaited<ReturnType<typeof profile>> }
  | { mfaRequired: true; mfaToken: string };

/** Сырсөз/Google текшерилгенден кийинки акыркы кадам: 2FA күйүк болсо код суралат. */
async function finishLogin(user: { id: string; role: Role; totpEnabled: boolean }): Promise<LoginResult> {
  if (user.totpEnabled) return { mfaRequired: true, mfaToken: signMfaToken(user.id) };
  await prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });
  return { token: signToken({ sub: user.id, role: user.role }), user: await profile(user.id) };
}

/** Google ID-токенин текшерет (кол тамга, audience, мөөнөт) жана маалыматын кайтарат. */
async function verifyGoogleCredential(credential: string) {
  if (!env.GOOGLE_CLIENT_ID) throw new AppError(503, 'GOOGLE_NOT_CONFIGURED');
  try {
    const ticket = await google.verifyIdToken({ idToken: credential, audience: env.GOOGLE_CLIENT_ID });
    const payload = ticket.getPayload();
    if (!payload?.sub || !payload.email || !payload.email_verified) throw new Error('unverified email');
    return { sub: payload.sub, email: payload.email.toLowerCase(), picture: payload.picture ?? null };
  } catch (err) {
    console.warn('[auth] Google token rejected:', err instanceof Error ? err.message : err);
    throw new AppError(401, 'GOOGLE_TOKEN_INVALID');
  }
}

export const authService = {
  /** Админ берген логин (же почта) жана сырсөз менен кирүү. */
  async login(login: string, password: string) {
    const user = await prisma.user.findFirst({ where: { OR: [{ login }, { email: login }] } });
    const ok = await verifyPassword(password, user?.passwordHash);
    if (!user || !user.passwordHash || !ok) throw new AppError(401, 'INVALID_CREDENTIALS');
    if (!user.isActive) throw new AppError(403, 'ACCOUNT_DISABLED');
    return finishLogin(user);
  },

  /** 2FA: сырсөздөн кийин колдонмодогу 6 сандуу код. */
  async verifyMfa(mfaToken: string, code: string) {
    const userId = verifyMfaToken(mfaToken);
    if (!userId) throw new AppError(401, 'MFA_EXPIRED');
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user || !user.isActive) throw new AppError(401, 'MFA_EXPIRED');
    if (!user.totpEnabled || !user.totpSecret || !verifyTotp(user.totpSecret, code)) {
      throw new AppError(401, 'MFA_INVALID_CODE');
    }
    await prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });
    return { token: signToken({ sub: user.id, role: user.role }), user: await profile(user.id) };
  },

  /** 2FA'ны жөндөө: жаңы ачкыч түзүлөт, бирок код менен ырасталмайынча күйбөйт. */
  async setupTotp(userId: string) {
    const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
    if (user.totpEnabled) throw new AppError(400, 'MFA_ALREADY_ENABLED');
    const secret = generateTotpSecret();
    await prisma.user.update({ where: { id: userId }, data: { totpSecret: secret } });
    const account = user.email ?? user.login ?? `${user.firstName} ${user.lastName}`;
    return { secret, otpauthUrl: otpauthUrl(secret, account) };
  },

  async enableTotp(userId: string, code: string) {
    const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
    if (user.totpEnabled) throw new AppError(400, 'MFA_ALREADY_ENABLED');
    if (!user.totpSecret || !verifyTotp(user.totpSecret, code)) throw new AppError(400, 'MFA_INVALID_CODE');
    await prisma.user.update({ where: { id: userId }, data: { totpEnabled: true } });
  },

  async disableTotp(userId: string, code: string) {
    const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
    if (!user.totpEnabled || !user.totpSecret) throw new AppError(400, 'MFA_NOT_ENABLED');
    if (!verifyTotp(user.totpSecret, code)) throw new AppError(400, 'MFA_INVALID_CODE');
    await prisma.user.update({ where: { id: userId }, data: { totpEnabled: false, totpSecret: null } });
  },

  async changePassword(userId: string, currentPassword: string, newPassword: string) {
    const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
    if (!user.passwordHash) throw new AppError(400, 'NO_PASSWORD_SET');
    if (!(await verifyPassword(currentPassword, user.passwordHash))) throw new AppError(400, 'WRONG_PASSWORD');
    await prisma.user.update({ where: { id: userId }, data: { passwordHash: await hashPassword(newPassword) } });
  },

  /**
   * Расмий Google аккаунт менен кирүү. Колдонуучуну админ алдын ала каттаган
   * болушу керек: өз алдынча катталуу жок. Биринчи кирүүдө Google'дун `sub`
   * идентификатору аккаунтка байланат, андан кийин ошол Google аккаунт гана кире алат.
   */
  async loginWithGoogle(credential: string) {
    const g = await verifyGoogleCredential(credential);

    const user =
      (await prisma.user.findUnique({ where: { googleId: g.sub } })) ??
      (await prisma.user.findUnique({ where: { email: g.email } }));

    if (!user) throw new AppError(403, 'NOT_REGISTERED');
    if (user.googleId && user.googleId !== g.sub) throw new AppError(403, 'GOOGLE_ACCOUNT_MISMATCH');
    if (!user.isActive) throw new AppError(403, 'ACCOUNT_DISABLED');

    await prisma.user.update({ where: { id: user.id }, data: { googleId: g.sub, avatarUrl: g.picture } });
    return finishLogin(user);
  },

  me: profile,
};
