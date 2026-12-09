import type { AttendanceStatus } from '@prisma/client';
import { prisma } from '../lib/prisma';
import type { AuthUser } from '../middleware/auth';
import { calculateGpa, isPassed, totalScore } from '../utils/gpaCalculator';
import { attendanceRate } from './attendance.service';

/** «Тобокелдеги» студенттин чектери. */
export const RISK = { gpa: 2.0, attendance: 70, minAttendanceRecords: 5 } as const;

/**
 * Деканат/админ үчүн аналитика: группалар боюнча орточо GPA жана катышуу,
 * ошондой эле тобокелдеги студенттер (GPA төмөн, катышуусу аз же предметтен кулаган).
 * Декан өз факультети менен гана чектелет.
 */
export const analyticsService = {
  async overview(user: AuthUser) {
    const facultyFilter = user.role === 'DEAN' && user.facultyId ? { facultyId: user.facultyId } : {};

    const groups = await prisma.group.findMany({
      where: facultyFilter,
      orderBy: [{ year: 'asc' }, { name: 'asc' }],
      select: {
        id: true,
        name: true,
        year: true,
        faculty: { select: { id: true, code: true, name: true } },
        students: {
          where: { role: 'STUDENT', isActive: true },
          select: {
            id: true,
            firstName: true,
            lastName: true,
            studentId: true,
            grades: { select: { module1: true, module2: true, exam: true, course: { select: { credits: true, name: true } } } },
          },
        },
      },
    });

    const studentIds = groups.flatMap((g) => g.students.map((s) => s.id));
    const att = studentIds.length
      ? await prisma.attendance.groupBy({ by: ['studentId', 'status'], where: { studentId: { in: studentIds } }, _count: { _all: true } })
      : [];
    const attByStudent = new Map<string, Partial<Record<AttendanceStatus, number>>>();
    for (const a of att) {
      const m = attByStudent.get(a.studentId) ?? {};
      m[a.status] = a._count._all;
      attByStudent.set(a.studentId, m);
    }

    const atRisk: Array<{
      id: string;
      fullName: string;
      studentId: string | null;
      group: string;
      gpa: number;
      attendance: number | null;
      failed: string[];
      reasons: Array<'LOW_GPA' | 'LOW_ATTENDANCE' | 'FAILED_COURSES'>;
    }> = [];

    const groupRows = groups.map((g) => {
      const stats = g.students.map((s) => {
        const items = s.grades.map((gr) => ({ total: totalScore(gr), credits: gr.course.credits, name: gr.course.name }));
        const gpa = calculateGpa(items);
        const graded = items.filter((i) => i.total > 0);
        // Экзамен коюлган (бардык бөлүгү толгон) жана өтпөгөн предметтер
        const failed = s.grades.filter((gr) => gr.exam > 0 && !isPassed(totalScore(gr))).map((gr) => gr.course.name);
        const counts = attByStudent.get(s.id) ?? {};
        const records = Object.values(counts).reduce((sum, n) => sum + (n ?? 0), 0);
        const rate = records ? attendanceRate(counts) : null;

        const reasons: Array<'LOW_GPA' | 'LOW_ATTENDANCE' | 'FAILED_COURSES'> = [];
        if (graded.length && gpa < RISK.gpa) reasons.push('LOW_GPA');
        if (rate !== null && records >= RISK.minAttendanceRecords && rate < RISK.attendance) reasons.push('LOW_ATTENDANCE');
        if (failed.length) reasons.push('FAILED_COURSES');
        if (reasons.length) {
          atRisk.push({
            id: s.id,
            fullName: `${s.lastName} ${s.firstName}`,
            studentId: s.studentId,
            group: g.name,
            gpa,
            attendance: rate,
            failed,
            reasons,
          });
        }
        return { gpa, hasGrades: graded.length > 0, rate, records };
      });

      const withGrades = stats.filter((s) => s.hasGrades);
      const withAtt = stats.filter((s) => s.rate !== null);
      const avg = (arr: number[]) => (arr.length ? Math.round((arr.reduce((a, b) => a + b, 0) / arr.length) * 100) / 100 : null);
      return {
        id: g.id,
        name: g.name,
        year: g.year,
        faculty: g.faculty,
        students: g.students.length,
        avgGpa: avg(withGrades.map((s) => s.gpa)),
        attendance: withAtt.length ? Math.round(avg(withAtt.map((s) => s.rate as number)) ?? 0) : null,
        atRisk: 0,
      };
    });

    const riskByGroup = new Map<string, number>();
    atRisk.forEach((r) => riskByGroup.set(r.group, (riskByGroup.get(r.group) ?? 0) + 1));
    groupRows.forEach((g) => (g.atRisk = riskByGroup.get(g.name) ?? 0));

    const allGpa = groupRows.filter((g) => g.avgGpa !== null);
    const allAtt = groupRows.filter((g) => g.attendance !== null);
    return {
      totals: {
        students: studentIds.length,
        groups: groups.length,
        avgGpa: allGpa.length ? Math.round((allGpa.reduce((s, g) => s + (g.avgGpa ?? 0) * g.students, 0) / Math.max(1, allGpa.reduce((s, g) => s + g.students, 0))) * 100) / 100 : null,
        attendance: allAtt.length ? Math.round(allAtt.reduce((s, g) => s + (g.attendance ?? 0), 0) / allAtt.length) : null,
        atRisk: atRisk.length,
      },
      thresholds: RISK,
      groups: groupRows,
      atRisk: atRisk.sort((a, b) => b.reasons.length - a.reasons.length || a.gpa - b.gpa),
    };
  },
};
