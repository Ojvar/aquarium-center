import { defineStore } from 'pinia';
import { computed } from 'vue';
import { useApi } from '@/services';
import { isCurrencyCode, type CurrencyCode, type CurrencySettings } from '@/domain/currency';
import { activeCurrency, currencySettings, explicitCurrency } from '@/utils/format';

const STORAGE_KEY = 'aquarium:currency';

function storedChoice(): CurrencyCode | null {
  try {
    const v = localStorage.getItem(STORAGE_KEY);
    return isCurrencyCode(v) ? v : null;
  } catch {
    return null;
  }
}

/**
 * Display currency. Prices are stored in USD; the rates live in `currencySettings`
 * (shared with the formatter). Until the visitor picks a currency it follows the language.
 */
export const useCurrencyStore = defineStore('currency', () => {
  const api = useApi();
  explicitCurrency.value = storedChoice();

  const settings = computed(() => currencySettings.value);
  const enabled = computed(() => currencySettings.value.enabled);

  async function load(): Promise<void> {
    try {
      currencySettings.value = await api.settings.currencies();
    } catch {
      // keep built-in demo rates
    }
  }

  function select(code: CurrencyCode): void {
    explicitCurrency.value = code;
    try {
      localStorage.setItem(STORAGE_KEY, code);
    } catch {
      // storage unavailable: choice lasts for this session only
    }
  }

  async function save(next: CurrencySettings): Promise<void> {
    currencySettings.value = await api.settings.updateCurrencies(next);
  }

  async function reset(): Promise<void> {
    currencySettings.value = await api.settings.resetCurrencies();
  }

  return { settings, enabled, active: activeCurrency, load, select, save, reset };
});
