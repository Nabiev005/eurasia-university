import type { Prisma } from '@prisma/client';
import { prisma } from '../lib/prisma';
import { AppError } from '../utils/AppError';
import type { PublicNewsQuery } from '../validators/public.validator';

/**
 * Ачык (кирүүсүз) башкы бет үчүн маалыматтар.
 * Жарыяланган жаңылыктар жана жалпы статистика гана берилет — жеке маалымат жок.
 */
const newsCardSelect = {
  id: true,
  title: true,
  summary: true,
  category: true,
  imageUrl: true,
  eventDate: true,
  location: true,
  createdAt: true,
} as const;

export const publicService = {
  async home() {
    const now = new Date();
    const [students, teachers, faculties, courses, books, facultyList, news, events] = await Promise.all([
      prisma.user.count({ where: { role: 'STUDENT', isActive: true } }),
      prisma.user.count({ where: { role: 'TEACHER', isActive: true } }),
      prisma.faculty.count(),
      prisma.course.count(),
      prisma.book.count(),
      prisma.faculty.findMany({
        orderBy: { name: 'asc' },
        select: { id: true, name: true, code: true, description: true, _count: { select: { groups: true, courses: true } } },
      }),
      prisma.news.findMany({
        where: { published: true, category: { not: 'events' } },
        orderBy: { createdAt: 'desc' },
        take: 6,
        select: newsCardSelect,
      }),
      // Жакынкы иш-чаралар: эң жакынкысы биринчи.
      prisma.news.findMany({
        where: { published: true, category: 'events', eventDate: { gte: startOfDay(now) } },
        orderBy: { eventDate: 'asc' },
        take: 4,
        select: newsCardSelect,
      }),
    ]);

    return {
      stats: { students, teachers, faculties, courses, books },
      faculties: facultyList,
      news,
      events,
    };
  },

  async listNews({ category, page, pageSize }: PublicNewsQuery) {
    const where: Prisma.NewsWhereInput = { published: true, ...(category && { category }) };
    const [items, total] = await Promise.all([
      prisma.news.findMany({
        where,
        // Иш-чаралар өткөрүлүүчү күнү боюнча, калгандары жарыяланган күнү боюнча.
        orderBy: category === 'events' ? [{ eventDate: 'desc' }, { createdAt: 'desc' }] : { createdAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
        select: newsCardSelect,
      }),
      prisma.news.count({ where }),
    ]);
    return { items, total, page, pageSize };
  },

  /** Google үчүн sitemap.xml: ачык барактар + жарыяланган бардык жаңылыктар. */
  async sitemap(baseUrl: string) {
    const news = await prisma.news.findMany({
      where: { published: true },
      select: { id: true, createdAt: true },
      orderBy: { createdAt: 'desc' },
      take: 5000,
    });
    const latest = news.reduce<Date | null>((max, n) => (!max || n.createdAt > max ? n.createdAt : max), null);
    const url = (loc: string, lastmod: Date | null, changefreq: string, priority: string) =>
      `  <url><loc>${baseUrl}${loc}</loc>${lastmod ? `<lastmod>${lastmod.toISOString()}</lastmod>` : ''}` +
      `<changefreq>${changefreq}</changefreq><priority>${priority}</priority></url>`;
    return [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
      url('/', latest, 'daily', '1.0'),
      url('/updates', latest, 'daily', '0.8'),
      url('/updates?category=events', latest, 'daily', '0.7'),
      ...news.map((n) => url(`/updates/${n.id}`, n.createdAt, 'monthly', '0.6')),
      '</urlset>',
    ].join('\n');
  },

  async getNews(id: string) {
    const item = await prisma.news.findFirst({
      where: { id, published: true },
      select: { ...newsCardSelect, content: true, author: { select: { firstName: true, lastName: true } } },
    });
    if (!item) throw new AppError(404, 'NOT_FOUND');
    return item;
  },
};

function startOfDay(d: Date) {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}
