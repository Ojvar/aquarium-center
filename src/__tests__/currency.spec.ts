import { beforeAll, describe, expect, it } from 'vitest';
import type { Address, CartLine } from '@/types';
import {
  convertFromBase,
  defaultSettings,
  normalizeCurrencySettings,
  orderCurrency,
  resolveCurrency,
  validateCurrencySettings,
} from '@/domain/currency';
import { activeLocale, formatPrice } from '@/utils/format';
import { createApi, type Api } from '@/services/api';
import { MemoryStorage } from '@/services/storage';
import { DEMO_ACCOUNTS } from '@/services/seed';

const address: Address = { fullName: 'Test User', phone: '+49 151 1234567', line1: 'Main St 1', city: 'Berlin', postalCode: '10115', country: 'Germany' };
const line = (productId: string, quantity: number): CartLine => ({ id: productId, kind: 'product', productId, quantity });

describe('currency conversion and rounding', () => {
  const s = defaultSettings();

  it('keeps 2 decimals for USD/EUR/AED/SAR', () => {
    expect(convertFromBase(10, 'USD', 1)).toBe(10);
    expect(convertFromBase(10, 'EUR', s.rates.EUR)).toBe(9.2);
    expect(convertFromBase(9.99, 'AED', s.rates.AED)).toBe(36.69);
    expect(convertFromBase(9.99, 'SAR', s.rates.SAR)).toBe(37.46);
  });

  it('rounds Rial to 1,000 and Toman to 100 with no decimals', () => {
    expect(convertFromBase(9.99, 'IRR', 1050000)).toBe(10490000); // 10,489,500 -> nearest 1,000
    expect(convertFromBase(9.99, 'IRT', 105000)).toBe(1049000); // 1,048,950 -> nearest 100
    expect(convertFromBase(0.0001, 'IRR', 1050000) % 1000).toBe(0);
  });

  it('derives Toman from Rial when normalizing settings', () => {
    const next = normalizeCurrencySettings({ ...s, rates: { ...s.rates, IRR: 1200000, IRT: 1 } }, '2026-12-10T00:00:00.000Z');
    expect(next.rates.IRT).toBe(120000);
  });

  it('validates settings', () => {
    expect(validateCurrencySettings(s)).toEqual({});
    expect(validateCurrencySettings({ ...s, rates: { ...s.rates, EUR: 0 } })).toHaveProperty(['rates.EUR']);
    expect(validateCurrencySettings({ ...s, rates: { ...s.rates, USD: 2 } })).toHaveProperty(['rates.USD']);
    expect(validateCurrencySettings({ ...s, enabled: [] })).toHaveProperty('enabled');
    expect(validateCurrencySettings({ ...s, enabled: ['USD'], defaultCurrency: 'EUR' })).toHaveProperty('defaultCurrency');
  });

  it('defaults to the locale currency until the user chooses one', () => {
    expect(resolveCurrency(s, null, 'en')).toBe('USD');
    expect(resolveCurrency(s, null, 'de')).toBe('EUR');
    expect(resolveCurrency(s, null, 'fa')).toBe('IRT');
    expect(resolveCurrency(s, null, 'ar')).toBe('AED');
    expect(resolveCurrency(s, 'SAR', 'fa')).toBe('SAR');
    const noToman = { ...s, enabled: s.enabled.filter((c) => c !== 'IRT'), defaultCurrency: 'EUR' as const };
    expect(resolveCurrency(noToman, null, 'fa')).toBe('EUR');
    expect(resolveCurrency(noToman, 'IRT', 'fa')).toBe('EUR');
  });
});

describe('price formatting', () => {
  it('formats Toman with a localized unit, Rial/Euro via Intl', () => {
    activeLocale.value = 'en';
    expect(formatPrice(10, { code: 'IRT', rate: 105000 })).toBe('1,050,000\u00a0Toman');
    expect(formatPrice(10, { code: 'USD', rate: 1 })).toBe('$10.00');
    expect(formatPrice(10, { code: 'IRR', rate: 1050000 })).toContain('10,500,000');
    activeLocale.value = 'de';
    expect(formatPrice(10, { code: 'EUR', rate: 0.92 })).toBe('9,20\u00a0€');
    activeLocale.value = 'fa';
    const fa = formatPrice(10, { code: 'IRT', rate: 105000 });
    expect(fa).toContain('تومان');
    expect(fa).toContain('۱٬۰۵۰٬۰۰۰');
    activeLocale.value = 'ar';
    expect(formatPrice(10, { code: 'AED', rate: 3.6725 })).toContain('٣٦٫٧٣');
    activeLocale.value = 'en';
  });

  it('shows legacy orders (no snapshot) in base currency', () => {
    expect(orderCurrency({})).toEqual({ code: 'USD', rate: 1 });
  });
});

describe('order currency snapshot', () => {
  let api: Api;
  beforeAll(async () => {
    api = createApi(new MemoryStorage(), () => new Date('2026-12-10T12:00:00Z'));
    await api.init();
  });

  it('only admins can change rates; invalid settings are rejected', async () => {
    await api.auth.login(DEMO_ACCOUNTS.customer.email, DEMO_ACCOUNTS.customer.password);
    const cur = await api.settings.currencies();
    await expect(api.settings.updateCurrencies(cur)).rejects.toMatchObject({ code: 'forbidden' });
    await api.auth.logout();
    await api.auth.login(DEMO_ACCOUNTS.admin.email, DEMO_ACCOUNTS.admin.password);
    await expect(api.settings.updateCurrencies({ ...cur, rates: { ...cur.rates, EUR: -1 } })).rejects.toMatchObject({ code: 'validation' });
    await api.auth.logout();
  });

  it('snapshots currency + server-side rate; later rate changes do not alter the order', async () => {
    await api.auth.login(DEMO_ACCOUNTS.admin.email, DEMO_ACCOUNTS.admin.password);
    const cur = await api.settings.currencies();
    const saved = await api.settings.updateCurrencies({ ...cur, rates: { ...cur.rates, EUR: 0.9, IRR: 1000000 } });
    expect(saved.rates.IRT).toBe(100000);
    await api.auth.logout();

    await api.auth.login(DEMO_ACCOUNTS.customer.email, DEMO_ACCOUNTS.customer.password);
    const before = (await api.products.get('rock-seiryu')).stock;
    const order = await api.orders.place({ lines: [line('rock-seiryu', 2)], email: 'demo@aquarium.demo', address, paymentMethod: 'cod', customerNote: '', currency: 'EUR' });
    expect(order.currency).toEqual({ code: 'EUR', rate: 0.9 });
    expect(order.total).toBeGreaterThan(0); // base (USD) amounts stay authoritative
    expect((await api.products.get('rock-seiryu')).stock).toBe(before - 2);
    await api.auth.logout();

    await api.auth.login(DEMO_ACCOUNTS.admin.email, DEMO_ACCOUNTS.admin.password);
    await api.settings.updateCurrencies({ ...saved, rates: { ...saved.rates, EUR: 0.5 } });
    const stored = (await api.orders.list()).find((o) => o.id === order.id)!;
    expect(stored.currency).toEqual({ code: 'EUR', rate: 0.9 });
    expect(stored.total).toBe(order.total);
    await api.settings.updateCurrencies({ ...saved, enabled: ['USD', 'EUR'], defaultCurrency: 'USD' });
    await api.auth.logout();

    await api.auth.login(DEMO_ACCOUNTS.customer.email, DEMO_ACCOUNTS.customer.password);
    await expect(
      api.orders.place({ lines: [line('rock-seiryu', 1)], email: 'demo@aquarium.demo', address, paymentMethod: 'cod', customerNote: '', currency: 'IRT' }),
    ).rejects.toMatchObject({ code: 'validation', fields: { currency: 'validation.currencyEnabled' } });
    const usd = await api.orders.place({ lines: [line('rock-seiryu', 1)], email: 'demo@aquarium.demo', address, paymentMethod: 'cod', customerNote: '' });
    expect(usd.currency).toEqual({ code: 'USD', rate: 1 });
  });
});
