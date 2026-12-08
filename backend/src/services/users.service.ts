import type { Prisma, Role } from '@prisma/client';
import { prisma } from '../lib/prisma';
import { AppError } from '../utils/AppError';
import { hashPassword } from '../utils/password';
import type { UserCreateInput, UserListQuery, UserUpdateInput } from '../validators/users.validator';

export const userPublicSelect = {
  id: true,
  email: true,
  login: true,
  firstName: true,
  lastName: true,
  middleName: true,
  role: true,
  phone: true,
  isActive: true,
  avatarUrl: true,
  lastLoginAt: true,
  studentId: true,
  groupId: true,
  facultyId: true,
  createdAt: true,
  group: { select: { id: true, name: true, year: true, faculty: { select: { id: true, name: true } } } },
  faculty: { select: { id: true, name: true } },
} satisfies Prisma.UserSelect;

export const usersService = {
  async list({ role, groupId, facultyId, q, page, pageSize }: UserListQuery) {
    const where: Prisma.UserWhereInput = {
      ...(role && { role }),
      ...(groupId && { groupId }),
      ...(facultyId && { OR: [{ facultyId }, { group: { facultyId } }] }),
      ...(q && {
        AND: [
          {
            OR: [
              { firstName: { contains: q, mode: 'insensitive' } },
              { lastName: { contains: q, mode: 'insensitive' } },
              { email: { contains: q, mode: 'insensitive' } },
              { login: { contains: q, mode: 'insensitive' } },
              { studentId: { contains: q, mode: 'insensitive' } },
            ],
          },
        ],
      }),
    };
    const [items, total] = await Promise.all([
      prisma.user.findMany({
        where,
        select: userPublicSelect,
        orderBy: [{ lastName: 'asc' }, { firstName: 'asc' }],
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      prisma.user.count({ where }),
    ]);
    return { items, total, page, pageSize };
  },

  async create({ password, ...data }: UserCreateInput) {
    if (!data.email && !data.login) throw new AppError(400, 'LOGIN_OR_EMAIL_REQUIRED');
    if (data.login && !password) throw new AppError(400, 'PASSWORD_REQUIRED');
    await assertUnique(data);
    return prisma.user.create({
      data: { ...normalizeRoleFields(data), ...(password && { passwordHash: await hashPassword(password) }) },
      select: userPublicSelect,
    });
  },

  async update(id: string, { password, ...data }: UserUpdateInput, actorId: string) {
    // Админ өзүн өзү бөгөттөп же ролун түшүрүп, системасыз калбашы үчүн.
    if (id === actorId && ((data.role && data.role !== 'ADMIN') || data.isActive === false)) {
      throw new AppError(400, 'CANNOT_DEMOTE_SELF');
    }
    const current = await prisma.user.findUnique({
      where: { id },
      select: { email: true, login: true, role: true, studentId: true, passwordHash: true },
    });
    if (!current) throw new AppError(404, 'NOT_FOUND');
    const pick = <K extends 'email' | 'login' | 'studentId'>(k: K) => (data[k] === undefined ? current[k] : data[k]);
    const role = data.role ?? current.role;
    const email = pick('email');
    const login = pick('login');
    if (!email && !login) throw new AppError(400, 'LOGIN_OR_EMAIL_REQUIRED');
    if (login && !password && !current.passwordHash) throw new AppError(400, 'PASSWORD_REQUIRED');
    await assertUnique({ email: data.email, login: data.login, role, studentId: pick('studentId') }, id);

    const emailChanged = data.email !== undefined && data.email !== current.email;
    return prisma.user.update({
      where: { id },
      data: {
        ...normalizeRoleFields({ ...data, role }),
        // Почта алмашса, мурунку Google аккаунттун байланышы үзүлөт.
        ...(emailChanged && { googleId: null, avatarUrl: null }),
        // Логин алынып салынса, сырсөз да өчөт.
        ...(login ? password && { passwordHash: await hashPassword(password) } : { passwordHash: null }),
      },
      select: userPublicSelect,
    });
  },

  async remove(id: string, actorId: string) {
    if (id === actorId) throw new AppError(400, 'CANNOT_DELETE_SELF');
    await prisma.user.delete({ where: { id } });
  },
};

/** Почта, логин жана студенттик билет уникалдуу; студентке билет милдеттүү. */
async function assertUnique(
  data: { email?: string | null; login?: string | null; role: Role; studentId?: string | null },
  excludeId?: string,
) {
  const not = excludeId ? { NOT: { id: excludeId } } : {};
  if (data.email && (await prisma.user.findFirst({ where: { email: data.email, ...not } }))) {
    throw new AppError(409, 'USER_EXISTS');
  }
  if (data.login && (await prisma.user.findFirst({ where: { login: data.login, ...not } }))) {
    throw new AppError(409, 'LOGIN_EXISTS');
  }
  if (data.role === 'STUDENT') {
    if (!data.studentId) throw new AppError(400, 'STUDENT_ID_REQUIRED');
    if (await prisma.user.findFirst({ where: { studentId: data.studentId, ...not } })) {
      throw new AppError(409, 'STUDENT_ID_EXISTS');
    }
  }
}

/** Студентте группа жана билет, калгандарында факультет гана сакталат. */
function normalizeRoleFields<T extends UserUpdateInput>(data: T): T {
  if (!data.role) return data;
  return data.role === 'STUDENT' ? { ...data, facultyId: null } : { ...data, studentId: null, groupId: null };
}
