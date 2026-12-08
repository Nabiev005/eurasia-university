import type { Prisma } from '@prisma/client';
import { prisma } from '../lib/prisma';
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
  update: (id: string, data: Partial<BookInput>) => prisma.book.update({ where: { id }, data }),
  remove: async (id: string) => {
    await prisma.book.delete({ where: { id } });
  },
};
