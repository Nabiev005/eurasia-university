import type { Prisma } from '@prisma/client';
import { prisma } from '../lib/prisma';
import { AppError } from '../utils/AppError';

export type NotificationType =
  | 'GRADE'
  | 'REQUEST_APPROVED'
  | 'REQUEST_REJECTED'
  | 'REQUEST_NEW'
  | 'NEWS'
  | 'APPLICATION'
  | 'SYSTEM';

export interface NotifyInput {
  type: NotificationType;
  /** Негизги текст: предметтин аты, жаңылыктын аталышы, справканын түрү (код) */
  title: string;
  body?: string | null;
  link?: string | null;
  /** Пландалган жаңылык үчүн: билдирүү ушул убакыттан баштап көрүнөт */
  createdAt?: Date;
}

/** createdAt келечекте болсо (пландалган жаңылык) билдирүү азырынча көрүнбөйт. */
const visible = (userId: string): Prisma.NotificationWhereInput => ({ userId, createdAt: { lte: new Date() } });

export const notificationsService = {
  async notify(userIds: string[], input: NotifyInput) {
    const ids = [...new Set(userIds)].filter(Boolean);
    if (!ids.length) return;
    await prisma.notification.createMany({ data: ids.map((userId) => ({ userId, ...input })) });
  },

  /** Ролдор боюнча (мисалы, жаңы арыз → админдер менен декандар). */
  async notifyRoles(roles: Array<'ADMIN' | 'DEAN' | 'TEACHER' | 'STUDENT'>, input: NotifyInput) {
    const users = await prisma.user.findMany({ where: { role: { in: roles }, isActive: true }, select: { id: true } });
    await notificationsService.notify(users.map((u) => u.id), input);
  },

  /** Бардык активдүү колдонуучуларга (жаңы жаңылык). */
  async notifyAll(input: NotifyInput, exceptUserId?: string) {
    const users = await prisma.user.findMany({
      where: { isActive: true, ...(exceptUserId && { NOT: { id: exceptUserId } }) },
      select: { id: true },
    });
    await notificationsService.notify(users.map((u) => u.id), input);
  },

  async list(userId: string, limit = 30) {
    const [items, unread] = await Promise.all([
      prisma.notification.findMany({ where: visible(userId), orderBy: { createdAt: 'desc' }, take: limit }),
      prisma.notification.count({ where: { ...visible(userId), readAt: null } }),
    ]);
    return { items, unread };
  },

  async markRead(userId: string, id: string) {
    const res = await prisma.notification.updateMany({ where: { id, userId, readAt: null }, data: { readAt: new Date() } });
    if (!res.count && !(await prisma.notification.findFirst({ where: { id, userId } }))) throw new AppError(404, 'NOT_FOUND');
  },

  markAllRead: (userId: string) =>
    prisma.notification.updateMany({ where: { ...visible(userId), readAt: null }, data: { readAt: new Date() } }),

  /** Эски окулган билдирүүлөрдү тазалоо (90 күндөн эски). */
  cleanup: () =>
    prisma.notification.deleteMany({
      where: { readAt: { not: null }, createdAt: { lt: new Date(Date.now() - 90 * 24 * 3600 * 1000) } },
    }),
};
