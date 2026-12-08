import { prisma } from '../lib/prisma';
import { AppError } from '../utils/AppError';
import type { FacultyInput } from '../validators/faculties.validator';

export const facultiesService = {
  list() {
    return prisma.faculty.findMany({
      orderBy: { name: 'asc' },
      include: { _count: { select: { groups: true, courses: true } } },
    });
  },

  async get(id: string) {
    return prisma.faculty.findUniqueOrThrow({
      where: { id },
      include: { groups: { orderBy: { name: 'asc' }, include: { _count: { select: { students: true } } } } },
    });
  },

  create: (data: FacultyInput) => prisma.faculty.create({ data }),
  update: (id: string, data: Partial<FacultyInput>) => prisma.faculty.update({ where: { id }, data }),
  remove: async (id: string) => {
    // Группалары бар факультетти өчүрүүгө болбойт (схемада onDelete: Restrict).
    const groups = await prisma.group.count({ where: { facultyId: id } });
    if (groups > 0) throw new AppError(409, 'HAS_DEPENDENCIES');
    await prisma.faculty.delete({ where: { id } });
  },
};
