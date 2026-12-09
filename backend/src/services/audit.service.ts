import type { Prisma } from '@prisma/client';
import { prisma } from '../lib/prisma';

export interface AuditEntry {
  actorId: string | null;
  action: string;
  entity: string;
  entityId?: string | null;
  method: string;
  path: string;
  status: number;
  ip?: string | null;
}

export const auditService = {
  record: (entry: AuditEntry) => prisma.auditLog.create({ data: entry }),

  async list({ entity, actorId, page, pageSize }: { entity?: string; actorId?: string; page: number; pageSize: number }) {
    const where: Prisma.AuditLogWhereInput = { ...(entity && { entity }), ...(actorId && { actorId }) };
    const [items, total] = await Promise.all([
      prisma.auditLog.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
        include: { actor: { select: { id: true, firstName: true, lastName: true, role: true } } },
      }),
      prisma.auditLog.count({ where }),
    ]);
    return { items, total, page, pageSize };
  },
};
