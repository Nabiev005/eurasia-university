/**
 * Өзгөчө кырдаал: админ телефонун жоготуп, 2FA коду менен кире албай калса.
 *   npm run reset-2fa -w backend -- --login ajbeknabiev90@gmail.com
 * (--login: логин же почта)
 */
import { prisma } from '../src/lib/prisma';

async function main() {
  const idx = process.argv.indexOf('--login');
  const value = idx > -1 ? process.argv[idx + 1]?.trim().toLowerCase() : undefined;
  if (!value) throw new Error('Колдонуу: npm run reset-2fa -w backend -- --login <логин же почта>');
  const user = await prisma.user.findFirst({ where: { OR: [{ login: value }, { email: value }] } });
  if (!user) throw new Error(`Колдонуучу табылган жок: ${value}`);
  await prisma.user.update({ where: { id: user.id }, data: { totpEnabled: false, totpSecret: null } });
  console.log(`✅ 2FA өчүрүлдү: ${user.lastName} ${user.firstName}`);
}

main()
  .catch((err) => {
    console.error('❌', err instanceof Error ? err.message : err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
