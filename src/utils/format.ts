import { computed, ref } from 'vue';
import type { Locale, LocalizedText } from '@/types';
import {
  BASE_CURRENCY,
  convertFromBase,
  CURRENCY_META,
  defaultSettings,
  resolveCurrency,
  type CurrencyCode,
  type CurrencySettings,
  type CurrencySnapshot,
} from '@/domain/currency';

export { BASE_CURRENCY };

/** Current UI locale, mirrored from vue-i18n so non-component code can format. */
export const activeLocale = ref<Locale>('en');

export const INTL_TAGS: Record<Locale, string> = {
  en: 'en-US',
  fa: 'fa-IR',
  ar: 'ar-EG',
  de: 'de-DE',
};

/** Exchange rates (loaded from the API) and the visitor's explicit currency choice (persisted). */
export const currencySettings = ref<CurrencySettings>(defaultSettings());
export const explicitCurrency = ref<CurrencyCode | null>(null);

export const activeCurrency = computed<CurrencyCode>(() => resolveCurrency(currencySettings.value, explicitCurrency.value, activeLocale.value));
export const activeSnapshot = computed<CurrencySnapshot>(() => ({ code: activeCurrency.value, rate: currencySettings.value.rates[activeCurrency.value] }));

/** Toman has no ISO code, so it is formatted by hand with a localized unit. */
const TOMAN_LABEL: Record<Locale, string> = { en: 'Toman', fa: 'تومان', ar: 'تومان', de: 'Toman' };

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

/** Format a base-currency (USD) amount in the given currency snapshot (default: the visitor's display currency). */
export function formatPrice(value: number, snapshot: CurrencySnapshot = activeSnapshot.value): string {
  const converted = convertFromBase(value, snapshot.code, snapshot.rate);
  if (snapshot.code === 'IRT') {
    return numberFormat({ maximumFractionDigits: 0 }).format(converted) + '\u00a0' + TOMAN_LABEL[activeLocale.value];
  }
  const digits = CURRENCY_META[snapshot.code].decimals;
  return numberFormat({ style: 'currency', currency: snapshot.code, minimumFractionDigits: digits, maximumFractionDigits: digits }).format(converted);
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
