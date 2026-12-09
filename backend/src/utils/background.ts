import { waitUntil } from '@vercel/functions';

/**
 * Жоопту кармабай фондо аткарылуучу иш (журнал, каталарды жазуу).
 * Vercel'де waitUntil функция жооп бергенден кийин да ишти бүтүрүүгө мүмкүнчүлүк берет.
 */
export function background(promise: Promise<unknown>) {
  const safe = promise.catch((err) => console.error('[background]', err));
  waitUntil(safe);
}
