import { prisma } from '../lib/prisma';
import { AppError } from '../utils/AppError';

export const MAX_UPLOAD_BYTES = 3 * 1024 * 1024;
const URL_PREFIX = '/api/uploads/';

/** Файлдын чыныгы түрүн биринчи байттары боюнча аныктайт (Content-Type'ка ишенбейбиз). */
function detectImage(buf: Buffer): string | null {
  if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'image/jpeg';
  if (buf.length >= 8 && buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'image/png';
  if (buf.length >= 12 && buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP') return 'image/webp';
  return null;
}

/** "/api/uploads/<id>" → id (порталдын өз файлы болсо). */
export function uploadIdFromUrl(url: string | null | undefined): string | null {
  return url?.startsWith(URL_PREFIX) ? url.slice(URL_PREFIX.length) : null;
}

export const uploadsService = {
  async create(body: unknown, userId: string) {
    if (!Buffer.isBuffer(body) || body.length === 0) throw new AppError(400, 'UPLOAD_INVALID');
    if (body.length > MAX_UPLOAD_BYTES) throw new AppError(413, 'UPLOAD_TOO_LARGE');
    const mime = detectImage(body);
    if (!mime) throw new AppError(415, 'UPLOAD_INVALID');
    const file = await prisma.upload.create({
      data: { mime, size: body.length, data: new Uint8Array(body), uploadedById: userId },
      select: { id: true, size: true, mime: true },
    });
    return { ...file, url: URL_PREFIX + file.id };
  },

  async get(id: string) {
    const file = await prisma.upload.findUnique({ where: { id }, select: { mime: true, data: true } });
    if (!file) throw new AppError(404, 'NOT_FOUND');
    return file;
  },

  /** Сүрөт алмашканда же жазуу өчкөндө эски файлды тазалайт (тышкы шилтемелерге тийбейт). */
  async removeReplaced(oldUrl: string | null | undefined, newUrl?: string | null) {
    const id = uploadIdFromUrl(oldUrl);
    if (!id || oldUrl === newUrl) return;
    await prisma.upload.deleteMany({ where: { id } });
  },
};
