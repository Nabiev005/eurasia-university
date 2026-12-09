import type { Prisma } from '@prisma/client';
import { prisma } from '../lib/prisma';
import { notificationsService } from './notifications.service';
import { uploadsService } from './uploads.service';
import { hasPermission } from '../config/permissions';
import type { AuthUser } from '../middleware/auth';
import { AppError } from '../utils/AppError';
import type { NewsInput, NewsListQuery } from '../validators/news.validator';

const authorSelect = { author: { select: { id: true, firstName: true, lastName: true } } } as const;

/** Окурмандарга көрүнгөн жаңылыктар: жарыяланган жана пландалган убактысы келген. */
export const visibleNews = (now = new Date()): Prisma.NewsWhereInput => ({
  published: true,
  OR: [{ publishAt: null }, { publishAt: { lte: now } }],
});

/** Тизменин тартиби: бекитилгендер өйдө, андан кийин жаңылары. */
export const newsOrder: Prisma.NewsOrderByWithRelationInput[] = [{ pinned: 'desc' }, { createdAt: 'desc' }];

/** Пландалган жаңылыктын датасы — жарыяланчу убактысы (тизмеде туура орунда турсун). */
function withDates<T extends Partial<NewsInput>>(data: T): T & { createdAt?: Date } {
  return data.publishAt ? { ...data, createdAt: data.publishAt } : data;
}

export const newsService = {
  async list(user: AuthUser, { category, page, pageSize }: NewsListQuery) {
    const canManage = hasPermission(user.role, 'news:manage');
    const where: Prisma.NewsWhereInput = {
      ...(!canManage && visibleNews()),
      ...(category && { category }),
    };
    const [items, total] = await Promise.all([
      prisma.news.findMany({
        where,
        include: authorSelect,
        orderBy: newsOrder,
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      prisma.news.count({ where }),
    ]);
    return { items, total, page, pageSize };
  },

  async get(user: AuthUser, id: string) {
    const item = await prisma.news.findUnique({ where: { id }, include: authorSelect });
    const visible = item?.published && (!item.publishAt || item.publishAt <= new Date());
    if (!item || (!visible && !hasPermission(user.role, 'news:manage'))) throw new AppError(404, 'NOT_FOUND');
    return item;
  },

  latest: (take = 3) =>
    prisma.news.findMany({
      where: visibleNews(),
      orderBy: newsOrder,
      take,
      select: { id: true, title: true, summary: true, category: true, createdAt: true, imageUrl: true },
    }),

  async create(authorId: string, data: NewsInput) {
    const item = await prisma.news.create({ data: { ...withDates(data), authorId }, include: authorSelect });
    // Бардыгына билдирүү (пландалган болсо — ошол убакта көрүнөт).
    if (item.published) {
      await notificationsService.notifyAll(
        { type: 'NEWS', title: item.title, body: item.summary, link: `/news?open=${item.id}`, createdAt: item.publishAt ?? undefined },
        authorId,
      );
    }
    return item;
  },
  async update(id: string, data: Partial<NewsInput>) {
    const before = await prisma.news.findUnique({ where: { id }, select: { imageUrl: true, images: true } });
    if (!before) throw new AppError(404, 'NOT_FOUND');
    const item = await prisma.news.update({ where: { id }, data: withDates(data), include: authorSelect });
    if (data.imageUrl !== undefined) await uploadsService.removeReplaced(before.imageUrl, data.imageUrl);
    if (data.images !== undefined) await uploadsService.removeMissing(before.images, data.images);
    return item;
  },
  remove: async (id: string) => {
    const item = await prisma.news.delete({ where: { id } });
    await uploadsService.removeReplaced(item.imageUrl);
    await uploadsService.removeMissing(item.images, []);
  },
};
