import ky from './ky';
import ru from './ru';

export type Lang = 'ky' | 'ru';
export type MessageKey = keyof typeof ky;

const dictionaries: Record<Lang, Record<MessageKey, string>> = { ky, ru };

/** Accept-Language же X-Lang башынан тилди аныктайт. Баштапкы тил — кыргызча. */
export function resolveLang(header?: string | string[]): Lang {
  const value = (Array.isArray(header) ? header[0] : header)?.toLowerCase() ?? '';
  return value.startsWith('ru') ? 'ru' : 'ky';
}

export function t(lang: Lang, key: MessageKey): string {
  return dictionaries[lang][key] ?? dictionaries.ky[key] ?? key;
}
