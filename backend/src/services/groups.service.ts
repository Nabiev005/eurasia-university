import { prisma } from '../lib/prisma';
import type { GroupInput } from '../validators/groups.validator';

export const groupsService = {
  list(facultyId?: string) {
    return prisma.group.findMany({
      where: facultyId ? { facultyId } : undefined,
      orderBy: [{ year: 'asc' }, { name: 'asc' }],
      include: {
        faculty: { select: { id: true, name: true, code: true } },
        _count: { select: { students: true, courses: true } },
      },
    });
  },

  students(groupId: string) {
    return prisma.user.findMany({
      where: { groupId, role: 'STUDENT' },
      orderBy: [{ lastName: 'asc' }, { firstName: 'asc' }],
      select: { id: true, firstName: true, lastName: true, middleName: true, studentId: true, email: true },
    });
  },

  create: (data: GroupInput) => prisma.group.create({ data }),
  update: (id: string, data: Partial<GroupInput>) => prisma.group.update({ where: { id }, data }),
  remove: async (id: string) => {
    await prisma.group.delete({ where: { id } });
  },
};
