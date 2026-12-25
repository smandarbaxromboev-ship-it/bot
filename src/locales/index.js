import ru from './ru.js';
import uz from './uz.js';
import en from './en.js';

const LOCALES = { ru, uz, en };

export function getLocale(lang = 'ru') {
  return LOCALES[lang] || LOCALES.ru;
}

export function getCurrencyLabel(lang, code) {
  const t = getLocale(lang);
  const info = t.currencies[code];
  if (!info) return code;
  return `${info.flag} ${info.code}`;
}

export function getCurrencyFullLabel(lang, code) {
  const t = getLocale(lang);
  const info = t.currencies[code];
  if (!info) return code;
  return `${info.flag} ${info.code} — ${info.name}`;
}

export const SUPPORTED_LANGUAGES = ['ru', 'uz', 'en'];
export const SUPPORTED_CURRENCIES = ['UZS', 'RUB', 'EUR', 'USD'];
export const TRACKED_CURRENCIES = ['USD', 'EUR', 'RUB'];
