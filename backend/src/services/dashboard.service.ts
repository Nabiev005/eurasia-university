import { prisma } from '../lib/prisma';
import type { AuthUser } from '../middleware/auth';
import { totalScore } from '../utils/gpaCalculator';
import { attendanceRate } from './attendance.service';
import { gradesService } from './grades.service';
import { newsService } from './news.service';
import { scheduleService } from './schedule.service';

interface Kpi {
  key: string;
  value: number;
  suffix?: string;
}
interface ChartPoint {
  name: string;
  value: number;
}

export interface DashboardData {
  role: AuthUser['role'];
  kpis: Kpi[];
  barChart: { titleKey: string; data: ChartPoint[] };
  pieChart: { titleKey: string; data: ChartPoint[] };
  today: Awaited<ReturnType<typeof scheduleService.today>>;
  news: Awaited<ReturnType<typeof newsService.latest>>;
}

const countsByStatus = (rows: Array<{ status: string; _count: { _all: number } }>) =>
  Object.fromEntries(rows.map((r) => [r.status, r._count._all]));

async function studentDashboard(user: AuthUser): Promise<Omit<DashboardData, 'news' | 'role'>> {
  const [grades, attendance, pending, today] = await Promise.all([
    user.groupId ? gradesService.my(user) : Promise.resolve({ rows: [], gpa: 0, earnedCredits: 0, totalCredits: 0 }),
    prisma.attendance.groupBy({ by: ['status'], where: { studentId: user.id }, _count: { _all: true } }),
    prisma.certificateRequest.count({ where: { userId: user.id, status: 'PENDING' } }),
    scheduleService.today(user),
  ]);
  const att = countsByStatus(attendance);
  return {
    kpis: [
      { key: 'gpa', value: grades.gpa },
      { key: 'credits', value: grades.earnedCredits },
      { key: 'attendanceRate', value: attendanceRate(att), suffix: '%' },
      { key: 'pendingRequests', value: pending },
    ],
    barChart: { titleKey: 'scoresByCourse', data: grades.rows.map((r) => ({ name: r.courseCode, value: r.total })) },
    pieChart: { titleKey: 'attendanceBreakdown', data: Object.entries(att).map(([name, value]) => ({ name, value })) },
    today,
  };
}

async function teacherDashboard(user: AuthUser): Promise<Omit<DashboardData, 'news' | 'role'>> {
  const [courses, attendance, today] = await Promise.all([
    prisma.course.findMany({
      where: { teacherId: user.id },
      include: {
        grades: { select: { module1: true, module2: true, exam: true } },
        groups: { select: { id: true, _count: { select: { students: true } } } },
      },
    }),
    prisma.attendance.groupBy({ by: ['status'], where: { course: { teacherId: user.id } }, _count: { _all: true } }),
    scheduleService.today(user),
  ]);
  const groupSizes = new Map<string, number>();
  courses.forEach((c) => c.groups.forEach((g) => groupSizes.set(g.id, g._count.students)));
  const att = countsByStatus(attendance);
  return {
    kpis: [
      { key: 'myCourses', value: courses.length },
      { key: 'myStudents', value: [...groupSizes.values()].reduce((s, n) => s + n, 0) },
      { key: 'lessonsToday', value: today.length },
      { key: 'attendanceRate', value: attendanceRate(att), suffix: '%' },
    ],
    barChart: {
      titleKey: 'avgScoreByCourse',
      data: courses.map((c) => ({
        name: c.code,
        value: c.grades.length
          ? Math.round(c.grades.reduce((s, g) => s + totalScore(g), 0) / c.grades.length)
          : 0,
      })),
    },
    pieChart: { titleKey: 'attendanceBreakdown', data: Object.entries(att).map(([name, value]) => ({ name, value })) },
    today,
  };
}

async function adminDashboard(): Promise<Omit<DashboardData, 'news' | 'role'>> {
  const [students, teachers, faculties, groups, courses, pending, faculty, requests] = await Promise.all([
    prisma.user.count({ where: { role: 'STUDENT' } }),
    prisma.user.count({ where: { role: 'TEACHER' } }),
    prisma.faculty.count(),
    prisma.group.count(),
    prisma.course.count(),
    prisma.certificateRequest.count({ where: { status: 'PENDING' } }),
    prisma.faculty.findMany({
      select: { code: true, groups: { select: { _count: { select: { students: true } } } } },
      orderBy: { code: 'asc' },
    }),
    prisma.certificateRequest.groupBy({ by: ['status'], _count: { _all: true } }),
  ]);
  return {
    kpis: [
      { key: 'students', value: students },
      { key: 'teachers', value: teachers },
      { key: 'groups', value: groups },
      { key: 'pendingRequests', value: pending },
      { key: 'faculties', value: faculties },
      { key: 'courses', value: courses },
    ],
    barChart: {
      titleKey: 'studentsByFaculty',
      data: faculty.map((f) => ({ name: f.code, value: f.groups.reduce((s, g) => s + g._count.students, 0) })),
    },
    pieChart: {
      titleKey: 'requestsByStatus',
      data: requests.map((r) => ({ name: r.status, value: r._count._all })),
    },
    today: [],
  };
}

export const dashboardService = {
  async get(user: AuthUser): Promise<DashboardData> {
    const [data, news] = await Promise.all([
      user.role === 'STUDENT'
        ? studentDashboard(user)
        : user.role === 'TEACHER'
          ? teacherDashboard(user)
          : adminDashboard(),
      newsService.latest(3),
    ]);
    return { role: user.role, ...data, news };
  },
};
