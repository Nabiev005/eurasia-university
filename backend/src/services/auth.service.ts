import { OAuth2Client } from 'google-auth-library';
import { env } from '../config/env';
import { ROLE_PERMISSIONS } from '../config/permissions';
import { prisma } from '../lib/prisma';
import { AppError } from '../utils/AppError';
import { signToken } from '../utils/jwt';
import { hashPassword, verifyPassword } from '../utils/password';
import { userPublicSelect } from './users.service';

const google = new OAuth2Client();

async function profile(userId: string) {
  const user = await prisma.user.findUnique({ where: { id: userId }, select: userPublicSelect });
  if (!user) throw new AppError(401, 'TOKEN_INVALID');
  return { ...user, permissions: ROLE_PERMISSIONS[user.role] };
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

    await prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });
    const token = signToken({ sub: user.id, role: user.role });
    return { token, user: await profile(user.id) };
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

    await prisma.user.update({
      where: { id: user.id },
      data: { googleId: g.sub, avatarUrl: g.picture, lastLoginAt: new Date() },
    });

    const token = signToken({ sub: user.id, role: user.role });
    return { token, user: await profile(user.id) };
  },

  me: profile,
};
