/**
 * Негизги администраторду түзөт (же бар болсо ADMIN ролун калыбына келтирет).
 * Башка маалыматка тийбейт — өндүрүштө каалаган убакта коопсуз иштетсе болот.
 *
 *   npm run db:seed -w backend
 *   npm run create-admin -w backend -- --email someone@gmail.com --first Аты --last Фамилиясы
 *
 * Кирүү Google аркылуу гана: почта админдин расмий Google аккаунту болушу керек.
 */
import 'dotenv/config';
import { PrismaClient } from '@prisma/client';

const DEFAULT_ADMIN_EMAIL = 'ajbeknabiev90@gmail.com';

function arg(name: string): string | undefined {
  const i = process.argv.indexOf(`--${name}`);
  return i > -1 ? process.argv[i + 1] : undefined;
}

async function main() {
  const email = (arg('email') ?? process.env.ADMIN_EMAIL ?? DEFAULT_ADMIN_EMAIL).trim().toLowerCase();
  const firstName = arg('first') ?? process.env.ADMIN_FIRST_NAME ?? 'Администратор';
  const lastName = arg('last') ?? process.env.ADMIN_LAST_NAME ?? 'ЕАУ';

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    console.error(`❌ Туура эмес почта: ${email}`);
    process.exit(1);
  }

  const prisma = new PrismaClient();
  try {
    const user = await prisma.user.upsert({
      where: { email },
      create: { email, firstName, lastName, role: 'ADMIN' },
      update: { role: 'ADMIN', isActive: true },
    });
    console.log(`✅ Администратор даяр: ${user.email} — Google аркылуу кире алат`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
