import type { Prisma } from '@prisma/client';
import { prisma } from '../lib/prisma';
import { uploadsService } from './uploads.service';
import type { BookInput, BookListQuery } from '../validators/library.validator';

export const libraryService = {
  async list({ q, category }: BookListQuery) {
    const where: Prisma.BookWhereInput = {
      ...(category && { category }),
      ...(q && {
        OR: [
          { title: { contains: q, mode: 'insensitive' } },
          { author: { contains: q, mode: 'insensitive' } },
          { isbn: { contains: q } },
        ],
      }),
    };
    const [items, categories] = await Promise.all([
      prisma.book.findMany({ where, orderBy: { title: 'asc' } }),
      prisma.book.groupBy({ by: ['category'], _count: { _all: true }, orderBy: { category: 'asc' } }),
    ]);
    return { items, categories: categories.map((c) => ({ name: c.category, count: c._count._all })) };
  },

  create: (data: BookInput) => prisma.book.create({ data }),
  async update(id: string, data: Partial<BookInput>) {
    const before = await prisma.book.findUnique({ where: { id }, select: { coverUrl: true } });
    const book = await prisma.book.update({ where: { id }, data });
    if (data.coverUrl !== undefined) await uploadsService.removeReplaced(before?.coverUrl, data.coverUrl);
    return book;
  },
  remove: async (id: string) => {
    const book = await prisma.book.delete({ where: { id } });
    await uploadsService.removeReplaced(book.coverUrl);
  },
};
