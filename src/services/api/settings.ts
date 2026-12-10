import type { CurrencySettings } from '@/domain/currency';
import { defaultSettings, normalizeCurrencySettings, validateCurrencySettings } from '@/domain/currency';
import type { ApiContext } from './context';
import { ApiError } from './errors';

export const CURRENCY_META_KEY = 'currencySettings';

export function readCurrencySettings(ctx: ApiContext): CurrencySettings {
  return ctx.db.getMeta<CurrencySettings>(CURRENCY_META_KEY, defaultSettings());
}

export function createSettingsApi(ctx: ApiContext) {
  return {
    /** Public: exchange rates are needed to display prices. */
    currencies(): Promise<CurrencySettings> {
      return Promise.resolve(readCurrencySettings(ctx));
    },

    /** Admin: set rates (relative to the USD base), enabled currencies and the default. */
    updateCurrencies(input: CurrencySettings): Promise<CurrencySettings> {
      ctx.requireAdmin();
      const errors = validateCurrencySettings(input);
      if (Object.keys(errors).length) throw new ApiError('validation', errors);
      const next = normalizeCurrencySettings(input, ctx.iso());
      ctx.db.setMeta(CURRENCY_META_KEY, next);
      return Promise.resolve(next);
    },

    /** Admin: back to the seeded demo rates. */
    resetCurrencies(): Promise<CurrencySettings> {
      ctx.requireAdmin();
      const next = { ...defaultSettings(), updatedAt: ctx.iso() };
      ctx.db.setMeta(CURRENCY_META_KEY, next);
      return Promise.resolve(next);
    },
  };
}
