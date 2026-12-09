import type { Prisma } from '@prisma/client';
import { prisma } from '../lib/prisma';
import { AppError } from '../utils/AppError';
import type { ApplicationInput, PublicNewsQuery } from '../validators/public.validator';
import { newsOrder, visibleNews } from './news.service';
import { notificationsService } from './notifications.service';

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
  pinned: true,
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
        where: { ...visibleNews(now), category: { not: 'events' } },
        orderBy: newsOrder,
        take: 6,
        select: newsCardSelect,
      }),
      // Жакынкы иш-чаралар: эң жакынкысы биринчи.
      prisma.news.findMany({
        where: { ...visibleNews(now), category: 'events', eventDate: { gte: startOfDay(now) } },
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
    const where: Prisma.NewsWhereInput = { ...visibleNews(), ...(category && { category }) };
    const [items, total] = await Promise.all([
      prisma.news.findMany({
        where,
        // Иш-чаралар өткөрүлүүчү күнү боюнча, калгандары жарыяланган күнү боюнча.
        orderBy: category === 'events' ? [{ eventDate: 'desc' }, { createdAt: 'desc' }] : newsOrder,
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
    const [news, faculties] = await Promise.all([
      prisma.news.findMany({
        where: visibleNews(),
        select: { id: true, createdAt: true },
        orderBy: { createdAt: 'desc' },
        take: 5000,
      }),
      prisma.faculty.findMany({ select: { id: true }, orderBy: { name: 'asc' } }),
    ]);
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
      url('/admissions', null, 'weekly', '0.8'),
      ...faculties.map((f) => url(`/faculties/${f.id}`, null, 'monthly', '0.7')),
      ...news.map((n) => url(`/updates/${n.id}`, n.createdAt, 'monthly', '0.6')),
      '</urlset>',
    ].join('\n');
  },

  async getNews(id: string) {
    const item = await prisma.news.findFirst({
      where: { id, ...visibleNews() },
      select: { ...newsCardSelect, content: true, images: true, author: { select: { firstName: true, lastName: true } } },
    });
    if (!item) throw new AppError(404, 'NOT_FOUND');
    return item;
  },

  /** Факультеттин ачык барагы: сүрөттөмө, декан, группалар жана предметтер. */
  async faculty(id: string) {
    const f = await prisma.faculty.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        code: true,
        description: true,
        deanName: true,
        groups: { select: { id: true, name: true, year: true, _count: { select: { students: true } } }, orderBy: [{ year: 'asc' }, { name: 'asc' }] },
        courses: { select: { id: true, name: true, code: true, credits: true, semester: true }, orderBy: [{ semester: 'asc' }, { name: 'asc' }] },
      },
    });
    if (!f) throw new AppError(404, 'NOT_FOUND');
    const { groups, ...rest } = f;
    return {
      ...rest,
      students: groups.reduce((s, g) => s + g._count.students, 0),
      groups: groups.map((g) => ({ id: g.id, name: g.name, year: g.year })),
    };
  },

  /** Абитуриенттер үчүн: факультеттердин тизмеси (арыз формасы үчүн). */
  facultiesBrief: () => prisma.faculty.findMany({ select: { id: true, name: true, code: true }, orderBy: { name: 'asc' } }),

  /** Абитуриенттин онлайн арызы. Админдер менен декандарга билдирүү барат. */
  async apply(data: ApplicationInput) {
    if (data.facultyId && !(await prisma.faculty.findUnique({ where: { id: data.facultyId } }))) {
      throw new AppError(400, 'NOT_FOUND');
    }
    const app = await prisma.application.create({
      data: {
        fullName: data.fullName,
        phone: data.phone,
        email: data.email ?? null,
        facultyId: data.facultyId ?? null,
        program: data.program ?? null,
        message: data.message ?? null,
      },
      select: { id: true },
    });
    await notificationsService.notifyRoles(['ADMIN', 'DEAN'], {
      type: 'APPLICATION',
      title: data.fullName,
      body: data.phone,
      link: '/admin?tab=applications',
    });
    return app;
  },
};

function startOfDay(d: Date) {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}
