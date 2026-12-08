import type { AttendanceStatus } from '@prisma/client';
import { prisma } from '../lib/prisma';
import type { AuthUser } from '../middleware/auth';
import type { AttendanceBulkInput, AttendanceListQuery } from '../validators/attendance.validator';
import { assertCanTeach } from './courses.service';

/** Катышуу пайызы: келген + кечиккен + себептүү / жалпы. */
export function attendanceRate(counts: Partial<Record<AttendanceStatus, number>>): number {
  const total = Object.values(counts).reduce((s, n) => s + (n ?? 0), 0);
  if (!total) return 100;
  const present = (counts.PRESENT ?? 0) + (counts.LATE ?? 0) + (counts.EXCUSED ?? 0);
  return Math.round((present / total) * 100);
}

export const attendanceService = {
  async my(user: AuthUser) {
    const records = await prisma.attendance.findMany({
      where: { studentId: user.id },
      orderBy: { date: 'desc' },
      include: { course: { select: { id: true, name: true, code: true } } },
    });

    const summary: Record<AttendanceStatus, number> = { PRESENT: 0, ABSENT: 0, LATE: 0, EXCUSED: 0 };
    const byCourse = new Map<string, { courseId: string; courseName: string; counts: Partial<Record<AttendanceStatus, number>> }>();
    for (const r of records) {
      summary[r.status]++;
      const entry = byCourse.get(r.courseId) ?? { courseId: r.courseId, courseName: r.course.name, counts: {} };
      entry.counts[r.status] = (entry.counts[r.status] ?? 0) + 1;
      byCourse.set(r.courseId, entry);
    }

    return {
      summary,
      rate: attendanceRate(summary),
      courses: [...byCourse.values()].map((c) => ({
        courseId: c.courseId,
        courseName: c.courseName,
        total: Object.values(c.counts).reduce((s, n) => s + (n ?? 0), 0),
        absent: c.counts.ABSENT ?? 0,
        rate: attendanceRate(c.counts),
      })),
      recent: records.slice(0, 30).map((r) => ({
        id: r.id,
        date: r.date,
        status: r.status,
        note: r.note,
        course: r.course,
      })),
    };
  },

  async list(user: AuthUser, { courseId, groupId, date }: AttendanceListQuery) {
    if (user.role === 'TEACHER') await assertCanTeach(user, courseId);
    const students = await prisma.user.findMany({
      where: { groupId, role: 'STUDENT' },
      orderBy: [{ lastName: 'asc' }, { firstName: 'asc' }],
      select: {
        id: true,
        firstName: true,
        lastName: true,
        studentId: true,
        attendance: { where: { courseId, date }, select: { status: true, note: true } },
      },
    });
    return students.map((s) => ({
      studentId: s.id,
      fullName: `${s.lastName} ${s.firstName}`,
      studentNumber: s.studentId,
      status: s.attendance[0]?.status ?? null,
      note: s.attendance[0]?.note ?? null,
    }));
  },

  async bulk(user: AuthUser, { courseId, date, records }: AttendanceBulkInput) {
    await assertCanTeach(user, courseId);
    await prisma.$transaction(
      records.map((r) =>
        prisma.attendance.upsert({
          where: { studentId_courseId_date: { studentId: r.studentId, courseId, date } },
          create: { studentId: r.studentId, courseId, date, status: r.status, note: r.note ?? null },
          update: { status: r.status, note: r.note ?? null },
        }),
      ),
    );
    return { saved: records.length };
  },
};
