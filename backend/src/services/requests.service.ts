import type { CertificateRequest, Prisma, RequestStatus } from '@prisma/client';
import { prisma } from '../lib/prisma';
import type { AuthUser } from '../middleware/auth';
import { AppError } from '../utils/AppError';
import { notificationsService } from './notifications.service';
import { buildVerifyUrl, createVerificationCode, parseVerificationCode } from '../utils/qrVerify';
import type { RequestCreateInput, RequestReviewInput } from '../validators/requests.validator';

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

const withVerifyUrl = <T extends CertificateRequest>(r: T) => ({
  ...r,
  verifyUrl: r.status === 'APPROVED' && r.verificationCode ? buildVerifyUrl(r.verificationCode) : null,
});

export const requestsService = {
  async create(user: AuthUser, data: RequestCreateInput) {
    const created = await prisma.certificateRequest.create({ data: { ...data, userId: user.id }, include: studentInclude });
    await notificationsService.notifyRoles(['ADMIN', 'DEAN'], {
      type: 'REQUEST_NEW',
      title: data.type,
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

  async review(id: string, { status, comment }: RequestReviewInput) {
    const approved = status === 'APPROVED';
    const updated = await prisma.certificateRequest.update({
      where: { id },
      data: {
        status,
        comment: comment ?? null,
        verificationCode: approved ? createVerificationCode(id) : null,
        issuedAt: approved ? new Date() : null,
      },
      include: studentInclude,
    });
    await notificationsService.notify([updated.userId], {
      type: approved ? 'REQUEST_APPROVED' : 'REQUEST_REJECTED',
      title: updated.type,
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
      issuedAt: r.issuedAt,
      student: {
        fullName: [u.lastName, u.firstName, u.middleName].filter(Boolean).join(' '),
        studentId: u.studentId,
        group: u.group?.name ?? null,
        year: u.group?.year ?? null,
        faculty: u.group?.faculty.name ?? null,
      },
    };
  },
};
