import { prisma } from '../lib/prisma';
import type { AuthUser } from '../middleware/auth';
import { AppError } from '../utils/AppError';
import { calculateGpa, enrichGrade } from '../utils/gpaCalculator';
import type { GradeUpsertInput, GradesListQuery } from '../validators/grades.validator';
import { assertCanTeach } from './courses.service';
import { notificationsService } from './notifications.service';

export const gradesService = {
  /** Студенттин өз баалары: группасынын бардык предметтери + GPA. */
  async my(user: AuthUser) {
    if (!user.groupId) throw new AppError(400, 'STUDENT_NO_GROUP');
    const courses = await prisma.course.findMany({
      where: { groups: { some: { id: user.groupId } } },
      orderBy: [{ semester: 'asc' }, { name: 'asc' }],
      include: {
        teacher: { select: { firstName: true, lastName: true } },
        grades: { where: { studentId: user.id } },
      },
    });

    const rows = courses.map((c) => {
      const g = c.grades[0];
      const scores = enrichGrade({ module1: g?.module1 ?? 0, module2: g?.module2 ?? 0, exam: g?.exam ?? 0 });
      return {
        courseId: c.id,
        courseName: c.name,
        courseCode: c.code,
        credits: c.credits,
        semester: c.semester,
        teacher: c.teacher ? `${c.teacher.lastName} ${c.teacher.firstName}` : null,
        updatedAt: g?.updatedAt ?? null,
        ...scores,
      };
    });

    return {
      rows,
      gpa: calculateGpa(rows),
      totalCredits: rows.reduce((s, r) => s + r.credits, 0),
      earnedCredits: rows.filter((r) => r.passed).reduce((s, r) => s + r.credits, 0),
    };
  },

  /** Окутуучу/админ үчүн: группанын студенттеринин тандалган предмет боюнча баалары. */
  async list(user: AuthUser, { courseId, groupId }: GradesListQuery) {
    if (user.role === 'TEACHER') await assertCanTeach(user, courseId);
    const students = await prisma.user.findMany({
      where: { groupId, role: 'STUDENT' },
      orderBy: [{ lastName: 'asc' }, { firstName: 'asc' }],
      select: {
        id: true,
        firstName: true,
        lastName: true,
        studentId: true,
        grades: { where: { courseId } },
      },
    });
    return students.map((s) => {
      const g = s.grades[0];
      return {
        studentId: s.id,
        fullName: `${s.lastName} ${s.firstName}`,
        studentNumber: s.studentId,
        ...enrichGrade({ module1: g?.module1 ?? 0, module2: g?.module2 ?? 0, exam: g?.exam ?? 0 }),
      };
    });
  },

  async upsert(user: AuthUser, { studentId, courseId, ...scores }: GradeUpsertInput) {
    await assertCanTeach(user, courseId);
    const grade = await prisma.grade.upsert({
      where: { studentId_courseId: { studentId, courseId } },
      create: { studentId, courseId, ...scores },
      update: scores,
      include: { course: { select: { name: true } } },
    });
    const result = enrichGrade(grade);
    // Студентке билдирүү: ошол предмет боюнча окула элек мурунку билдирүү алмаштырылат.
    await prisma.notification.deleteMany({ where: { userId: studentId, type: 'GRADE', title: grade.course.name, readAt: null } });
    await notificationsService.notify([studentId], {
      type: 'GRADE',
      title: grade.course.name,
      body: `${result.total} (${result.letter})`,
      link: '/grades',
    });
    const { course: _course, ...rest } = result;
    return rest;
  },
};
