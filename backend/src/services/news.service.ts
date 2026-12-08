import type { Prisma } from '@prisma/client';
import { prisma } from '../lib/prisma';
import { uploadsService } from './uploads.service';
import { hasPermission } from '../config/permissions';
import type { AuthUser } from '../middleware/auth';
import { AppError } from '../utils/AppError';
import type { NewsInput, NewsListQuery } from '../validators/news.validator';

const authorSelect = { author: { select: { id: true, firstName: true, lastName: true } } } as const;

export const newsService = {
  async list(user: AuthUser, { category, page, pageSize }: NewsListQuery) {
    const canManage = hasPermission(user.role, 'news:manage');
    const where: Prisma.NewsWhereInput = {
      ...(!canManage && { published: true }),
      ...(category && { category }),
    };
    const [items, total] = await Promise.all([
      prisma.news.findMany({
        where,
        include: authorSelect,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      prisma.news.count({ where }),
    ]);
    return { items, total, page, pageSize };
  },

  async get(user: AuthUser, id: string) {
    const item = await prisma.news.findUnique({ where: { id }, include: authorSelect });
    if (!item || (!item.published && !hasPermission(user.role, 'news:manage'))) throw new AppError(404, 'NOT_FOUND');
    return item;
  },

  latest: (take = 3) =>
    prisma.news.findMany({
      where: { published: true },
      orderBy: { createdAt: 'desc' },
      take,
      select: { id: true, title: true, summary: true, category: true, createdAt: true, imageUrl: true },
    }),

  create: (authorId: string, data: NewsInput) => prisma.news.create({ data: { ...data, authorId }, include: authorSelect }),
  async update(id: string, data: Partial<NewsInput>) {
    const before = await prisma.news.findUnique({ where: { id }, select: { imageUrl: true } });
    const item = await prisma.news.update({ where: { id }, data, include: authorSelect });
    if (data.imageUrl !== undefined) await uploadsService.removeReplaced(before?.imageUrl, data.imageUrl);
    return item;
  },
  remove: async (id: string) => {
    const item = await prisma.news.delete({ where: { id } });
    await uploadsService.removeReplaced(item.imageUrl);
  },
};
