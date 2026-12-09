import { ref } from 'vue';
import type { Locale, LocalizedText } from '@/types';

/** Current UI locale, mirrored from vue-i18n so non-component code can format. */
export const activeLocale = ref<Locale>('en');

export const INTL_TAGS: Record<Locale, string> = {
  en: 'en-US',
  fa: 'fa-IR',
  ar: 'ar-EG',
  de: 'de-DE',
};

/** Prices are stored in USD (base currency) and formatted per locale. */
export const BASE_CURRENCY = 'USD';

const cache = new Map<string, Intl.NumberFormat>();

function numberFormat(options: Intl.NumberFormatOptions): Intl.NumberFormat {
  const key = activeLocale.value + JSON.stringify(options);
  let nf = cache.get(key);
  if (!nf) {
    nf = new Intl.NumberFormat(INTL_TAGS[activeLocale.value], options);
    cache.set(key, nf);
  }
  return nf;
}

export function formatPrice(value: number): string {
  return numberFormat({ style: 'currency', currency: BASE_CURRENCY }).format(value);
}

export function formatNumber(value: number, maximumFractionDigits = 0): string {
  return numberFormat({ maximumFractionDigits }).format(value);
}

export function formatPercent(value: number): string {
  return numberFormat({ style: 'percent', maximumFractionDigits: 0 }).format(value / 100);
}

export function formatDate(iso: string, withTime = true): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString(INTL_TAGS[activeLocale.value], {
    dateStyle: 'medium',
    ...(withTime ? { timeStyle: 'short' as const } : {}),
  });
}

/** Localized catalog/product text with English fallback. */
export function localized(base: string, translations?: LocalizedText): string {
  const loc = activeLocale.value;
  if (loc === 'en') return base;
  return translations?.[loc]?.trim() || base;
}

export function productName(p: { name: string; nameI18n?: LocalizedText | undefined }): string {
  return localized(p.name, p.nameI18n);
}

export function productDescription(p: { description: string; descriptionI18n?: LocalizedText | undefined }): string {
  return localized(p.description, p.descriptionI18n);
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

export function round(value: number, digits = 1): number {
  const f = 10 ** digits;
  return Math.round(value * f) / f;
}
