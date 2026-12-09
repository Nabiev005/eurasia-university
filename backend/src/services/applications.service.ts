import type { Prisma } from '@prisma/client';
import { prisma } from '../lib/prisma';
import type { ApplicationListQuery, ApplicationUpdateInput } from '../validators/applications.validator';

export const applicationsService = {
  async list({ status, page, pageSize }: ApplicationListQuery) {
    const where: Prisma.ApplicationWhereInput = status ? { status } : {};
    const [items, total, counts] = await Promise.all([
      prisma.application.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
        include: { faculty: { select: { id: true, name: true } } },
      }),
      prisma.application.count({ where }),
      prisma.application.groupBy({ by: ['status'], _count: { _all: true } }),
    ]);
    return {
      items,
      total,
      page,
      pageSize,
      counts: Object.fromEntries(counts.map((c) => [c.status, c._count._all])),
    };
  },

  update: (id: string, data: ApplicationUpdateInput) =>
    prisma.application.update({ where: { id }, data, include: { faculty: { select: { id: true, name: true } } } }),

  remove: (id: string) => prisma.application.delete({ where: { id } }),
};
