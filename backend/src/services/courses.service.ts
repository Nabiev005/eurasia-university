import type { Prisma } from '@prisma/client';
import { prisma } from '../lib/prisma';
import { canManageAnyCourse } from '../config/permissions';
import type { AuthUser } from '../middleware/auth';
import { AppError } from '../utils/AppError';
import type { CourseInput, CourseListQuery, CourseUpdateInput, MaterialInput } from '../validators/courses.validator';

const courseInclude = {
  teacher: { select: { id: true, firstName: true, lastName: true } },
  faculty: { select: { id: true, name: true } },
  groups: { select: { id: true, name: true } },
  _count: { select: { materials: true } },
} satisfies Prisma.CourseInclude;

/** Окутуучу ушул предметти окутабы? Админ/декан үчүн дайыма true. */
export async function assertCanTeach(user: AuthUser, courseId: string) {
  const course = await prisma.course.findUnique({ where: { id: courseId }, select: { teacherId: true } });
  if (!course) throw new AppError(404, 'NOT_FOUND');
  if (!canManageAnyCourse(user.role) && course.teacherId !== user.id) {
    throw new AppError(403, 'NOT_COURSE_TEACHER');
  }
}

function scopeFor(user: AuthUser, query: CourseListQuery): Prisma.CourseWhereInput {
  if (user.role === 'STUDENT') {
    if (!user.groupId) throw new AppError(400, 'STUDENT_NO_GROUP');
    return { groups: { some: { id: user.groupId } } };
  }
  if (user.role === 'TEACHER') return { teacherId: user.id };
  return {
    ...(query.facultyId && { facultyId: query.facultyId }),
    ...(query.groupId && { groups: { some: { id: query.groupId } } }),
  };
}

export const coursesService = {
  list(user: AuthUser, query: CourseListQuery) {
    return prisma.course.findMany({
      where: scopeFor(user, query),
      include: courseInclude,
      orderBy: [{ semester: 'asc' }, { name: 'asc' }],
    });
  },

  async get(user: AuthUser, id: string) {
    const course = await prisma.course.findFirst({
      where: { id, ...scopeFor(user, {}) },
      include: { ...courseInclude, materials: { orderBy: { createdAt: 'desc' } } },
    });
    if (!course) throw new AppError(404, 'NOT_FOUND');
    return course;
  },

  create({ groupIds, ...data }: CourseInput) {
    return prisma.course.create({
      data: { ...data, groups: { connect: groupIds.map((id) => ({ id })) } },
      include: courseInclude,
    });
  },

  update(id: string, { groupIds, ...data }: CourseUpdateInput) {
    return prisma.course.update({
      where: { id },
      data: { ...data, ...(groupIds && { groups: { set: groupIds.map((gid) => ({ id: gid })) } }) },
      include: courseInclude,
    });
  },

  async remove(id: string) {
    await prisma.course.delete({ where: { id } });
  },

  async addMaterial(user: AuthUser, courseId: string, data: MaterialInput) {
    await assertCanTeach(user, courseId);
    return prisma.courseMaterial.create({ data: { ...data, courseId } });
  },

  async removeMaterial(user: AuthUser, courseId: string, materialId: string) {
    await assertCanTeach(user, courseId);
    await prisma.courseMaterial.delete({ where: { id: materialId, courseId } });
  },
};
