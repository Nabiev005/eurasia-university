import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import ky from './locales/ky.json';
import ru from './locales/ru.json';

export const LANGUAGES = [
  { code: 'ky', label: 'Кыргызча', short: 'КЫР' },
  { code: 'ru', label: 'Русский', short: 'РУС' },
] as const;

const LANG_KEY = 'eiu_lang';
const saved = localStorage.getItem(LANG_KEY);

void i18n.use(initReactI18next).init({
  resources: { ky: { translation: ky }, ru: { translation: ru } },
  lng: saved === 'ru' || saved === 'ky' ? saved : 'ky', // баштапкы тил — кыргызча
  fallbackLng: 'ky',
  interpolation: { escapeValue: false },
});

i18n.on('languageChanged', (lng) => {
  localStorage.setItem(LANG_KEY, lng);
  document.documentElement.lang = lng;
});
document.documentElement.lang = i18n.language;

/** Датаны тандалган тилде форматтоо. */
export function formatDate(value: string | Date, opts: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'long', year: 'numeric' }) {
  const locale = i18n.language === 'ru' ? 'ru-RU' : 'ky-KG';
  try {
    return new Intl.DateTimeFormat(locale, opts).format(new Date(value));
  } catch {
    return new Intl.DateTimeFormat('ru-RU', opts).format(new Date(value));
  }
}

export default i18n;
