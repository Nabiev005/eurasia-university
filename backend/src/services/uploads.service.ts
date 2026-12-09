import { prisma } from '../lib/prisma';
import { AppError } from '../utils/AppError';

export const MAX_UPLOAD_BYTES = 3 * 1024 * 1024;
let lastSweep = 0;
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

  /** Галереядан алынып салынган сүрөттөрдү тазалайт. */
  async removeMissing(before: string[], after: string[]) {
    const keep = new Set(after);
    const ids = before.filter((u) => !keep.has(u)).map(uploadIdFromUrl).filter((v): v is string => !!v);
    if (ids.length) await prisma.upload.deleteMany({ where: { id: { in: ids } } });
  },

  /**
   * Эч жерге байланбаган сүрөттөрдү тазалоо: форма толтурулбай жабылса жүктөлгөн
   * файл базада калып калат. 1 күндөн эски жана эч бир жаңылыкка/китепке
   * тиешеси жок (жаңылык, китеп, кол/мөөр, берилген справка) файлдар өчүрүлөт. Саатына бир жолудан көп иштебейт.
   */
  async sweepOrphans(force = false) {
    if (!force && Date.now() - lastSweep < 60 * 60 * 1000) return 0;
    lastSweep = Date.now();
    return prisma.$executeRaw`
      DELETE FROM "Upload" u
      WHERE u."createdAt" < now() - interval '1 day'
        AND NOT EXISTS (
          SELECT 1 FROM "News" n
          WHERE n."imageUrl" = '/api/uploads/' || u.id OR ('/api/uploads/' || u.id) = ANY(n.images)
        )
        AND NOT EXISTS (SELECT 1 FROM "Book" b WHERE b."coverUrl" = '/api/uploads/' || u.id)
        AND NOT EXISTS (
          SELECT 1 FROM "User" us
          WHERE us."signatureUrl" = '/api/uploads/' || u.id OR us."stampUrl" = '/api/uploads/' || u.id
        )
        AND NOT EXISTS (
          SELECT 1 FROM "CertificateRequest" cr
          WHERE cr."signatureUrl" = '/api/uploads/' || u.id OR cr."stampUrl" = '/api/uploads/' || u.id
        )`;
  },

  /** Сүрөт алмашканда же жазуу өчкөндө эски файлды тазалайт (тышкы шилтемелерге тийбейт). */
  async removeReplaced(oldUrl: string | null | undefined, newUrl?: string | null) {
    const id = uploadIdFromUrl(oldUrl);
    if (!id || oldUrl === newUrl) return;
    await prisma.upload.deleteMany({ where: { id } });
  },
};
