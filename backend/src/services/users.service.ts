import type { Prisma, Role } from '@prisma/client';
import { prisma } from '../lib/prisma';
import { AppError } from '../utils/AppError';
import { hashPassword } from '../utils/password';
import crypto from 'node:crypto';
import type { UserBulkInput, UserCreateInput, UserListQuery, UserUpdateInput } from '../validators/users.validator';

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

  /**
   * Excel/CSV'ден көптөп кошуу. Алгач бардык саптар текшерилет: бир сапта ката болсо,
   * эч ким кошулбайт (жарым-жартылай импорт болбосун). Логин берилбесе студенттик
   * билеттен (студент) же аты-жөнүнөн (окутуучу) түзүлөт; сырсөз кокус түзүлүп,
   * бир гана жолу кайтарылат — басып чыгарып таратуу үчүн.
   */
  async bulkCreate({ role, groupId, facultyId, dryRun, rows }: UserBulkInput) {
    const groups = await prisma.group.findMany({ select: { id: true, name: true } });
    const groupByName = new Map(groups.map((g) => [normalizeKey(g.name), g.id]));
    if (groupId && !groups.some((g) => g.id === groupId)) throw new AppError(400, 'GROUP_NOT_FOUND');

    const errors: Array<{ row: number; code: string; value?: string }> = [];
    const seen = { studentId: new Set<string>(), email: new Set<string>(), login: new Set<string>() };

    // Базада бар маанилер (бир суроо менен)
    const studentIds = rows.map((r) => r.studentId).filter((v): v is string => !!v);
    const emails = rows.map((r) => r.email).filter((v): v is string => !!v);
    const logins = rows.map((r) => r.login).filter((v): v is string => !!v);
    const existing = await prisma.user.findMany({
      where: { OR: [{ studentId: { in: studentIds } }, { email: { in: emails } }, { login: { in: logins } }] },
      select: { studentId: true, email: true, login: true },
    });
    const taken = {
      studentId: new Set(existing.map((u) => u.studentId).filter(Boolean)),
      email: new Set(existing.map((u) => u.email).filter(Boolean)),
      login: new Set(existing.map((u) => u.login).filter(Boolean)),
    };

    const prepared = rows.map((r, i) => {
      const row = i + 1;
      let gid: string | null = null;
      if (role === 'STUDENT') {
        if (!r.studentId) errors.push({ row, code: 'STUDENT_ID_REQUIRED' });
        else if (taken.studentId.has(r.studentId) || seen.studentId.has(r.studentId)) {
          errors.push({ row, code: 'STUDENT_ID_EXISTS', value: r.studentId });
        } else seen.studentId.add(r.studentId);
        gid = r.group ? groupByName.get(normalizeKey(r.group)) ?? null : groupId ?? null;
        if (r.group && !gid) errors.push({ row, code: 'GROUP_NOT_FOUND', value: r.group });
      }
      if (r.email) {
        if (taken.email.has(r.email) || seen.email.has(r.email)) errors.push({ row, code: 'USER_EXISTS', value: r.email });
        else seen.email.add(r.email);
      }
      if (r.login) {
        if (taken.login.has(r.login) || seen.login.has(r.login)) errors.push({ row, code: 'LOGIN_EXISTS', value: r.login });
        else seen.login.add(r.login);
      }
      return { ...r, groupId: gid };
    });

    if (errors.length || dryRun) return { created: [], errors, valid: rows.length - new Set(errors.map((e) => e.row)).size };

    // Логиндерди түзүү (уникалдуулукту базадан да текшеребиз)
    const base = prepared.map((r) => r.login ?? makeLogin(role, r));
    const candidates = await prisma.user.findMany({
      where: { OR: [...new Set(base)].map((b) => ({ login: { startsWith: b } })) },
      select: { login: true },
    });
    const usedLogins = new Set([...candidates.map((c) => c.login), ...seen.login]);
    const finalLogins = prepared.map((r, i) => {
      if (r.login) return r.login;
      let login = base[i];
      for (let n = 2; usedLogins.has(login); n++) login = `${base[i]}${n}`;
      usedLogins.add(login);
      return login;
    });

    // Сырсөздөрдү хештеп, бардыгын бир сурам менен жазабыз (Vercel'дин убакыт чеги үчүн тез болсун).
    const passwords = prepared.map(() => generatePassword());
    const hashes: string[] = [];
    for (const p of passwords) hashes.push(await hashPassword(p));
    await prisma.user.createMany({
      data: prepared.map((r, i) => ({
        role,
        firstName: r.firstName,
        lastName: r.lastName,
        middleName: r.middleName ?? null,
        email: r.email ?? null,
        phone: r.phone ?? null,
        login: finalLogins[i],
        passwordHash: hashes[i],
        ...(role === 'STUDENT' ? { studentId: r.studentId, groupId: r.groupId } : { facultyId: facultyId ?? null }),
      })),
    });
    const saved = await prisma.user.findMany({
      where: { login: { in: finalLogins } },
      select: { id: true, login: true, group: { select: { name: true } } },
    });
    const byLogin = new Map(saved.map((u) => [u.login, u]));
    const created = prepared.map((r, i) => {
      const u = byLogin.get(finalLogins[i]);
      return {
        id: u?.id ?? '',
        lastName: r.lastName,
        firstName: r.firstName,
        middleName: r.middleName ?? null,
        studentId: r.studentId ?? null,
        group: u?.group?.name ?? null,
        login: finalLogins[i],
        password: passwords[i],
      };
    });
    return { created, errors: [], valid: created.length };
  },

  /** Админ колдонуучунун сырсөзүн жаңылайт (кокус түзүлгөн, бир жолу көрсөтүлөт). */
  async resetPassword(id: string) {
    const user = await prisma.user.findUnique({ where: { id }, select: { login: true } });
    if (!user) throw new AppError(404, 'NOT_FOUND');
    if (!user.login) throw new AppError(400, 'NO_PASSWORD_SET');
    const password = generatePassword();
    await prisma.user.update({ where: { id }, data: { passwordHash: await hashPassword(password) } });
    return { login: user.login, password };
  },

  /** Телефонун жоготкон колдонуучунун 2FA'сын өчүрүү. */
  async resetTotp(id: string) {
    await prisma.user.update({ where: { id }, data: { totpEnabled: false, totpSecret: null } });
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

const normalizeKey = (v: string) => v.trim().toUpperCase().replace(/\s+/g, '');

/** Кириллицаны латынга (логин үчүн). */
const TRANSLIT: Record<string, string> = {
  а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'e', ж: 'j', з: 'z', и: 'i', й: 'y', к: 'k', л: 'l', м: 'm',
  н: 'n', ң: 'n', о: 'o', ө: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ү: 'u', ф: 'f', х: 'h', ц: 'ts', ч: 'ch',
  ш: 'sh', щ: 'sch', ъ: '', ы: 'y', ь: '', э: 'e', ю: 'yu', я: 'ya',
};

export function transliterate(v: string): string {
  return [...v.toLowerCase()].map((ch) => TRANSLIT[ch] ?? ch).join('').replace(/[^a-z0-9]/g, '');
}

/** Студент: билеттин номери (2024-0123 → 2024-0123); окутуучу: a.asanov */
function makeLogin(role: 'STUDENT' | 'TEACHER', r: { firstName: string; lastName: string; studentId?: string | null }) {
  if (role === 'STUDENT' && r.studentId) {
    const fromId = r.studentId.toLowerCase().replace(/[^a-z0-9._-]/g, '');
    if (fromId.length >= 3) return fromId.slice(0, 40);
  }
  const login = `${transliterate(r.firstName).slice(0, 1)}.${transliterate(r.lastName)}`.slice(0, 36);
  return login.length >= 3 ? login : `user${crypto.randomInt(1000, 9999)}`;
}

/** Окууга жеңил, бирок тандап табуу кыйын сырсөз (ачык окшош белгилер жок: 0/O, 1/l). */
export function generatePassword(length = 10): string {
  const chars = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < length; i++) out += chars[crypto.randomInt(chars.length)];
  // кеминде бир сан болсун
  return /\d/.test(out) ? out : out.slice(0, -1) + String(crypto.randomInt(2, 10) % 8 + 2);
}
