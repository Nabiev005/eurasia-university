import type { CertificateRequest, Prisma, RequestStatus } from '@prisma/client';
import { prisma } from '../lib/prisma';
import type { AuthUser } from '../middleware/auth';
import { AppError } from '../utils/AppError';
import { notificationsService } from './notifications.service';
import { buildVerifyUrl, createVerificationCode, parseVerificationCode } from '../utils/qrVerify';
import type { RequestCreateInput, RequestReviewInput, SignerInput, TemplateInput } from '../validators/requests.validator';

const studentInclude = {
  user: {
    select: {
      id: true,
      firstName: true,
      lastName: true,
      middleName: true,
      studentId: true,
      group: { select: { name: true, year: true, faculty: { select: { name: true } } } },
    },
  },
} satisfies Prisma.CertificateRequestInclude;

type StudentInfo = Prisma.CertificateRequestGetPayload<{ include: typeof studentInclude }>['user'];

const withVerifyUrl = <T extends CertificateRequest>(r: T) => ({
  ...r,
  verifyUrl: r.status === 'APPROVED' && r.verificationCode ? buildVerifyUrl(r.verificationCode) : null,
});

/** Бишкек убактысы боюнча "дд.мм.гггг". */
function formatDay(d: Date) {
  return new Intl.DateTimeFormat('ru-RU', { timeZone: 'Asia/Bishkek', day: '2-digit', month: '2-digit', year: 'numeric' }).format(d);
}

/** Окуу жылы сентябрдан башталат: 2026-жылдын октябры → "2026–2027". */
function academicYear(d: Date) {
  const y = d.getUTCFullYear();
  return d.getUTCMonth() >= 8 ? `${y}–${y + 1}` : `${y - 1}–${y}`;
}

/** Шаблондогу белгилер. Фронтенддеги тизме (TemplatesModal) менен бирдей болушу керек. */
export const TEMPLATE_PLACEHOLDERS = ['аты_жөнү', 'факультет', 'курс', 'группа', 'студ_билет', 'максаты', 'окуу_жылы', 'күнү'] as const;

export function renderTemplate(text: string, user: StudentInfo, purpose: string | null, date = new Date()) {
  const values: Record<string, string> = {
    аты_жөнү: [user.lastName, user.firstName, user.middleName].filter(Boolean).join(' '),
    факультет: user.group?.faculty.name ?? '—',
    курс: user.group ? String(user.group.year) : '—',
    группа: user.group?.name ?? '—',
    студ_билет: user.studentId ?? '—',
    максаты: purpose?.trim() || 'талап кылынган жерге көрсөтүү үчүн',
    окуу_жылы: academicYear(date),
    күнү: formatDay(date),
  };
  return text.replace(/\{([^{}\s]{1,30})\}/g, (m, key: string) => values[key] ?? m);
}

/** "Айбек Набиев" → "А. Набиев" (справкадагы кол коюучунун аты). */
function signerShortName(u: { firstName: string; lastName: string }) {
  return `${u.firstName.charAt(0)}. ${u.lastName}`;
}

const templateOrder = [{ sortOrder: 'asc' }, { createdAt: 'asc' }] satisfies Prisma.CertificateTemplateOrderByWithRelationInput[];

export const requestsService = {
  async create(user: AuthUser, data: RequestCreateInput) {
    const template = await prisma.certificateTemplate.findUnique({ where: { id: data.templateId } });
    if (!template || !template.isActive) throw new AppError(404, 'TEMPLATE_NOT_FOUND');
    const created = await prisma.certificateRequest.create({
      data: { templateId: template.id, title: template.title, purpose: data.purpose ?? null, userId: user.id },
      include: studentInclude,
    });
    await notificationsService.notifyRoles(['ADMIN', 'DEAN'], {
      type: 'REQUEST_NEW',
      title: template.title,
      body: `${created.user.lastName} ${created.user.firstName}`,
      link: '/requests',
    });
    const { user: _u, ...rest } = created;
    return withVerifyUrl(rest);
  },

  async my(user: AuthUser) {
    const items = await prisma.certificateRequest.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: 'desc' },
      include: studentInclude,
    });
    return items.map(withVerifyUrl);
  },

  async list(status?: RequestStatus) {
    const items = await prisma.certificateRequest.findMany({
      where: status ? { status } : undefined,
      orderBy: [{ status: 'asc' }, { createdAt: 'desc' }],
      include: studentInclude,
    });
    return items.map(withVerifyUrl);
  },

  /** Бекитээрдин алдында деканга көрсөтүлөт: шаблон студенттин маалыматы менен толтурулган. */
  async preview(id: string) {
    const r = await prisma.certificateRequest.findUnique({ where: { id }, include: { ...studentInclude, template: true } });
    if (!r) throw new AppError(404, 'NOT_FOUND');
    const heading = r.heading ?? r.template?.heading ?? 'СПРАВКА';
    const body = r.body ?? (r.template ? renderTemplate(r.template.body, r.user, r.purpose) : '');
    return { heading, body };
  },

  async review(id: string, reviewer: AuthUser, { status, comment, heading, body }: RequestReviewInput) {
    const approved = status === 'APPROVED';
    const current = await prisma.certificateRequest.findUnique({ where: { id }, include: { ...studentInclude, template: true } });
    if (!current) throw new AppError(404, 'NOT_FOUND');

    let snapshot: Prisma.CertificateRequestUpdateInput = {
      heading: null,
      body: null,
      signerName: null,
      signerPosition: null,
      signatureUrl: null,
      stampUrl: null,
    };
    if (approved) {
      const signer = await prisma.user.findUniqueOrThrow({
        where: { id: reviewer.id },
        select: { firstName: true, lastName: true, position: true, signatureUrl: true, stampUrl: true },
      });
      if (!signer.signatureUrl || !signer.stampUrl) throw new AppError(400, 'SIGNER_NOT_READY');
      const now = new Date();
      // Текст бекитилген учурда сакталат: шаблон же колдонуучунун маалыматы кийин өзгөрсө да справка өзгөрбөйт.
      snapshot = {
        heading: heading ?? current.template?.heading ?? 'СПРАВКА',
        body: body ?? (current.template ? renderTemplate(current.template.body, current.user, current.purpose, now) : ''),
        signerName: signerShortName(signer),
        signerPosition: signer.position,
        signatureUrl: signer.signatureUrl,
        stampUrl: signer.stampUrl,
      };
    }

    const updated = await prisma.certificateRequest.update({
      where: { id },
      data: {
        status,
        comment: comment ?? null,
        verificationCode: approved ? createVerificationCode(id) : null,
        issuedAt: approved ? new Date() : null,
        ...snapshot,
      },
      include: studentInclude,
    });
    await notificationsService.notify([updated.userId], {
      type: approved ? 'REQUEST_APPROVED' : 'REQUEST_REJECTED',
      title: updated.title ?? updated.type ?? '',
      body: comment ?? null,
      link: '/requests',
    });
    return withVerifyUrl(updated);
  },

  /** Ачык текшерүү: QR-коддогу код аркылуу справканын чыныгы экенин тастыктайт. */
  async verify(code: string) {
    const requestId = parseVerificationCode(code);
    if (!requestId) throw new AppError(404, 'CERTIFICATE_INVALID');
    const r = await prisma.certificateRequest.findUnique({ where: { id: requestId }, include: studentInclude });
    if (!r || r.status !== 'APPROVED' || r.verificationCode !== code) throw new AppError(404, 'CERTIFICATE_INVALID');
    const u = r.user;
    return {
      valid: true,
      id: r.id,
      type: r.type,
      title: r.title,
      issuedAt: r.issuedAt,
      signerName: r.signerName,
      signerPosition: r.signerPosition,
      student: {
        fullName: [u.lastName, u.firstName, u.middleName].filter(Boolean).join(' '),
        studentId: u.studentId,
        group: u.group?.name ?? null,
        year: u.group?.year ?? null,
        faculty: u.group?.faculty.name ?? null,
      },
    };
  },

  /* ---------- Шаблондор ---------- */
  templates(all: boolean) {
    return prisma.certificateTemplate.findMany({ where: all ? undefined : { isActive: true }, orderBy: templateOrder });
  },

  createTemplate(data: TemplateInput) {
    return prisma.certificateTemplate.create({ data });
  },

  async updateTemplate(id: string, data: TemplateInput) {
    await prisma.certificateTemplate.findUniqueOrThrow({ where: { id } }).catch(() => {
      throw new AppError(404, 'TEMPLATE_NOT_FOUND');
    });
    return prisma.certificateTemplate.update({ where: { id }, data });
  },

  /** Колдонулган шаблон өчүрүлбөйт, жашырылат (эски суроо-талаптар аталышын жоготпосун). */
  async deleteTemplate(id: string) {
    const used = await prisma.certificateRequest.count({ where: { templateId: id } });
    if (used > 0) {
      await prisma.certificateTemplate.update({ where: { id }, data: { isActive: false } });
      return { deleted: false, hidden: true };
    }
    await prisma.certificateTemplate.delete({ where: { id } }).catch(() => {
      throw new AppError(404, 'TEMPLATE_NOT_FOUND');
    });
    return { deleted: true, hidden: false };
  },

  /* ---------- Кол коюучу (декан/админ) ---------- */
  getSigner(user: AuthUser) {
    return prisma.user.findUniqueOrThrow({
      where: { id: user.id },
      select: { firstName: true, lastName: true, position: true, signatureUrl: true, stampUrl: true },
    });
  },

  /** Эски кол/мөөр файлы өчүрүлбөйт: мурун берилген справкалар аны колдонот (керексиз болсо sweepOrphans тазалайт). */
  updateSigner(user: AuthUser, data: SignerInput) {
    return prisma.user.update({
      where: { id: user.id },
      data: { position: data.position ?? null, signatureUrl: data.signatureUrl ?? null, stampUrl: data.stampUrl ?? null },
      select: { firstName: true, lastName: true, position: true, signatureUrl: true, stampUrl: true },
    });
  },
};
