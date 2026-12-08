import type { Prisma } from '@prisma/client';
import { prisma } from '../lib/prisma';
import type { AuthUser } from '../middleware/auth';
import { AppError } from '../utils/AppError';
import type { ScheduleInput, ScheduleListQuery, ScheduleUpdateInput } from '../validators/schedule.validator';

export const scheduleInclude = {
  course: { select: { id: true, name: true, code: true } },
  group: { select: { id: true, name: true } },
  teacher: { select: { id: true, firstName: true, lastName: true } },
} satisfies Prisma.ScheduleEntryInclude;

/** Бүгүнкү күндүн номери: 1 = дүйшөмбү ... 7 = жекшемби. */
export const todayDayOfWeek = () => ((new Date().getDay() + 6) % 7) + 1;

export const scheduleService = {
  list(user: AuthUser, query: ScheduleListQuery) {
    let where: Prisma.ScheduleEntryWhereInput;
    if (user.role === 'STUDENT') {
      if (!user.groupId) throw new AppError(400, 'STUDENT_NO_GROUP');
      where = { groupId: user.groupId };
    } else if (query.groupId) {
      where = { groupId: query.groupId };
    } else if (query.teacherId || user.role === 'TEACHER') {
      where = { teacherId: query.teacherId ?? user.id };
    } else {
      where = {};
    }
    return prisma.scheduleEntry.findMany({
      where,
      include: scheduleInclude,
      orderBy: [{ dayOfWeek: 'asc' }, { startTime: 'asc' }],
    });
  },

  today(user: AuthUser) {
    const day = todayDayOfWeek();
    const where: Prisma.ScheduleEntryWhereInput =
      user.role === 'STUDENT'
        ? { groupId: user.groupId ?? '__none__', dayOfWeek: day }
        : { teacherId: user.id, dayOfWeek: day };
    return prisma.scheduleEntry.findMany({ where, include: scheduleInclude, orderBy: { startTime: 'asc' } });
  },

  create: (data: ScheduleInput) => prisma.scheduleEntry.create({ data, include: scheduleInclude }),
  update: (id: string, data: ScheduleUpdateInput) =>
    prisma.scheduleEntry.update({ where: { id }, data, include: scheduleInclude }),
  remove: async (id: string) => {
    await prisma.scheduleEntry.delete({ where: { id } });
  },
};
