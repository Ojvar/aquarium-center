import { createI18n } from 'vue-i18n';
import { Lang, type QuasarLanguage } from 'quasar';
import type { Locale } from '@/types';
import { activeLocale } from '@/utils/format';
import en from './en';
import fa from './fa';
import ar from './ar';
import de from './de';

export type { MessageSchema } from './types';
import type { MessageSchema } from './types';

export interface LocaleMeta {
  id: Locale;
  /** Native name shown in the switcher. */
  label: string;
  short: string;
  dir: 'ltr' | 'rtl';
}

export const LOCALES: readonly LocaleMeta[] = [
  { id: 'en', label: 'English', short: 'EN', dir: 'ltr' },
  { id: 'fa', label: 'فارسی', short: 'فا', dir: 'rtl' },
  { id: 'ar', label: 'العربية', short: 'ع', dir: 'rtl' },
  { id: 'de', label: 'Deutsch', short: 'DE', dir: 'ltr' },
];

export const DEFAULT_LOCALE: Locale = 'en';
const STORAGE_KEY = 'aquarium:locale';

export function isLocale(value: unknown): value is Locale {
  return typeof value === 'string' && LOCALES.some((l) => l.id === value);
}

const messages: Record<Locale, MessageSchema> = { en, fa, ar, de };

export const i18n = createI18n({
  legacy: false,
  locale: DEFAULT_LOCALE,
  fallbackLocale: DEFAULT_LOCALE,
  messages,
  missingWarn: false,
  fallbackWarn: false,
});

const quasarPacks: Record<Locale, () => Promise<{ default: QuasarLanguage }>> = {
  en: () => import('quasar/lang/en-US.js'),
  fa: () => import('quasar/lang/fa-IR.js'),
  ar: () => import('quasar/lang/ar.js'),
  de: () => import('quasar/lang/de-DE.js'),
};

export function storedLocale(): Locale {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (isLocale(saved)) return saved;
  } catch {
    // storage unavailable
  }
  return DEFAULT_LOCALE;
}

/** Switch UI language: messages, Quasar components, text direction, Intl formatting. */
export async function setLocale(locale: Locale, persist = true): Promise<void> {
  const meta = LOCALES.find((l) => l.id === locale) ?? LOCALES[0]!;
  const pack = await quasarPacks[meta.id]();
  Lang.set(pack.default as Parameters<typeof Lang.set>[0]);
  i18n.global.locale.value = meta.id;
  activeLocale.value = meta.id;
  const html = document.documentElement;
  html.setAttribute('lang', meta.id);
  html.setAttribute('dir', meta.dir);
  if (!persist) return;
  try {
    localStorage.setItem(STORAGE_KEY, meta.id);
  } catch {
    // ignore
  }
}

/** Translate outside of components (stores, notifications). */
export function t(key: string, params?: Record<string, unknown>): string {
  return params ? i18n.global.t(key, params) : i18n.global.t(key);
}
