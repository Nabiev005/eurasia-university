import { prisma } from '../lib/prisma';

const cut = (v: string | null | undefined, max: number) => (v ? v.slice(0, max) : null);

export interface ErrorEntry {
  source: 'server' | 'client';
  message: string;
  stack?: string | null;
  path?: string | null;
  userId?: string | null;
  userAgent?: string | null;
}

export const errorLogService = {
  record: (e: ErrorEntry) =>
    prisma.errorLog.create({
      data: {
        source: e.source,
        message: cut(e.message, 1000) ?? 'unknown',
        stack: cut(e.stack, 8000),
        path: cut(e.path, 500),
        userId: e.userId ?? null,
        userAgent: cut(e.userAgent, 300),
      },
    }),

  async list(page: number, pageSize: number) {
    const [items, total] = await Promise.all([
      prisma.errorLog.findMany({ orderBy: { createdAt: 'desc' }, skip: (page - 1) * pageSize, take: pageSize }),
      prisma.errorLog.count(),
    ]);
    return { items, total, page, pageSize };
  },

  clear: () => prisma.errorLog.deleteMany({}),
};
