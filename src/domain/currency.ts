import type { Locale } from '@/types';

/** Prices are stored in this currency; all other currencies are display conversions. */
export const BASE_CURRENCY = 'USD' as const;

export const CURRENCY_CODES = ['USD', 'EUR', 'IRR', 'IRT', 'AED', 'SAR'] as const;
export type CurrencyCode = (typeof CURRENCY_CODES)[number];

export function isCurrencyCode(value: unknown): value is CurrencyCode {
  return typeof value === 'string' && (CURRENCY_CODES as readonly string[]).includes(value);
}

interface CurrencyMeta {
  /** Fraction digits shown. */
  decimals: number;
  /** Converted amounts are rounded to a multiple of this step (in the display currency). */
  step: number;
}

export const CURRENCY_META: Record<CurrencyCode, CurrencyMeta> = {
  USD: { decimals: 2, step: 0.01 },
  EUR: { decimals: 2, step: 0.01 },
  AED: { decimals: 2, step: 0.01 },
  SAR: { decimals: 2, step: 0.01 },
  /** Rial: whole numbers, rounded to 1,000 Rial. */
  IRR: { decimals: 0, step: 1000 },
  /** Toman = Rial / 10 (not an ISO code): whole numbers, rounded to 100 Toman. */
  IRT: { decimals: 0, step: 100 },
};

/** 1 unit of base currency (USD) = rate units of the currency. */
export interface CurrencySettings {
  rates: Record<CurrencyCode, number>;
  enabled: CurrencyCode[];
  /** Fallback display currency when the visitor's language default is disabled. */
  defaultCurrency: CurrencyCode;
  updatedAt: string;
}

/** Rate used for a price at the time it was charged. */
export interface CurrencySnapshot {
  code: CurrencyCode;
  rate: number;
}

/** Plausible demo rates (editable by admins under Admin → Settings). IRR is an open-market style value. */
export const DEFAULT_CURRENCY_SETTINGS: CurrencySettings = {
  rates: { USD: 1, EUR: 0.92, AED: 3.6725, SAR: 3.75, IRR: 1050000, IRT: 105000 },
  enabled: ['USD', 'EUR', 'IRT', 'IRR', 'AED', 'SAR'],
  defaultCurrency: 'USD',
  updatedAt: '2026-12-01T00:00:00.000Z',
};

export const LOCALE_DEFAULT_CURRENCY: Record<Locale, CurrencyCode> = { en: 'USD', de: 'EUR', fa: 'IRT', ar: 'AED' };

export function defaultSettings(): CurrencySettings {
  return { ...DEFAULT_CURRENCY_SETTINGS, rates: { ...DEFAULT_CURRENCY_SETTINGS.rates }, enabled: [...DEFAULT_CURRENCY_SETTINGS.enabled] };
}

/** Explicit user choice > language default > admin default > USD. Only enabled currencies qualify. */
export function resolveCurrency(settings: CurrencySettings, explicit: CurrencyCode | null, locale: Locale): CurrencyCode {
  const ok = (c: CurrencyCode | null): c is CurrencyCode => c !== null && settings.enabled.includes(c);
  if (ok(explicit)) return explicit;
  const byLocale = LOCALE_DEFAULT_CURRENCY[locale];
  if (ok(byLocale)) return byLocale;
  if (ok(settings.defaultCurrency)) return settings.defaultCurrency;
  return settings.enabled[0] ?? BASE_CURRENCY;
}

/** Convert a base-currency amount and round it for display/charging. */
export function convertFromBase(amount: number, code: CurrencyCode, rate: number): number {
  const { step, decimals } = CURRENCY_META[code];
  const raw = amount * rate;
  const rounded = Math.round(raw / step) * step;
  return Number(rounded.toFixed(decimals));
}

/** Snapshot to display legacy orders (created before multi-currency) in base currency. */
export function orderCurrency(order: { currency?: CurrencySnapshot | undefined }): CurrencySnapshot {
  return order.currency ?? { code: BASE_CURRENCY, rate: 1 };
}

/** Returns field → i18n key errors. IRT is always derived from IRR (÷ 10). */
export function validateCurrencySettings(input: CurrencySettings): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const code of CURRENCY_CODES) {
    const r = input.rates[code];
    if (typeof r !== 'number' || !Number.isFinite(r) || r <= 0 || r > 1e9) errors['rates.' + code] = 'validation.rate';
  }
  if (input.rates.USD !== 1) errors['rates.USD'] = 'validation.rateBase';
  if (!Array.isArray(input.enabled) || input.enabled.length === 0 || !input.enabled.every(isCurrencyCode)) errors.enabled = 'validation.currencyEnabled';
  else if (!input.enabled.includes(input.defaultCurrency)) errors.defaultCurrency = 'validation.currencyDefault';
  return errors;
}

export function normalizeCurrencySettings(input: CurrencySettings, updatedAt: string): CurrencySettings {
  const rates = { ...input.rates };
  rates.IRT = Number((rates.IRR / 10).toFixed(6));
  return { rates, enabled: CURRENCY_CODES.filter((c) => input.enabled.includes(c)), defaultCurrency: input.defaultCurrency, updatedAt };
}
