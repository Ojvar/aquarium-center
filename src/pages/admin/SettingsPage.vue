<template>
  <div>
    <h1 class="aq-page-title">{{ t('admin.settings.title') }}</h1>
    <p class="aq-subtitle q-mb-lg">{{ t('admin.settings.subtitle') }}</p>

    <section class="aq-card q-pa-lg q-mb-lg">
      <div class="text-h6 q-mb-xs">{{ t('admin.settings.currencies') }}</div>
      <p class="text-muted q-mb-md">{{ t('admin.settings.baseNote') }}</p>

      <q-form greedy novalidate @submit="save">
        <div class="rate-grid text-caption text-muted q-mb-xs">
          <span>{{ t('currency.label') }}</span><span>{{ t('admin.settings.rate') }}</span><span>{{ t('admin.settings.preview') }}</span><span>{{ t('admin.settings.enabled') }}</span><span>{{ t('admin.settings.default') }}</span>
        </div>
        <div v-for="c in CURRENCY_CODES" :key="c" class="rate-grid items-center q-py-xs" :data-test="'rate-row-' + c">
          <div>
            <div class="text-weight-bold">{{ c }}</div>
            <div class="text-caption text-muted">{{ t('currency.names.' + c) }}</div>
          </div>
          <q-input
            :model-value="c === 'IRT' ? form.rates.IRR / 10 : form.rates[c]"
            dense
            outlined
            type="number"
            step="any"
            min="0"
            :readonly="c === 'USD' || c === 'IRT'"
            :hint="c === 'USD' ? t('admin.settings.baseRate') : c === 'IRT' ? t('admin.settings.derived') : undefined"
            :error="!!errors['rates.' + c]"
            :error-message="errors['rates.' + c]"
            :data-test="'rate-' + c"
            @update:model-value="(v) => setRate(c, v)"
          />
          <div class="tabular text-muted">{{ preview(c) }}</div>
          <q-toggle v-model="form.enabled" :val="c" color="positive" :aria-label="t('admin.settings.enabled')" :data-test="'enable-' + c" />
          <q-radio v-model="form.defaultCurrency" :val="c" :disable="!form.enabled.includes(c)" :aria-label="t('admin.settings.default')" />
        </div>
        <div v-if="errors.enabled || errors.defaultCurrency" class="text-negative q-mt-sm">{{ errors.enabled ?? errors.defaultCurrency }}</div>
        <p class="text-caption text-muted q-mt-md">{{ t('admin.settings.defaultHint') }}</p>
        <p class="text-caption text-muted">{{ t('admin.settings.rateNote') }} · {{ t('admin.settings.updated', { date: formatDate(form.updatedAt) }) }}</p>
        <div class="row q-gutter-sm q-mt-sm">
          <q-btn type="submit" unelevated no-caps color="primary" text-color="dark" icon="save" :loading="busy" :label="t('common.save')" data-test="settings-save" />
          <q-btn flat no-caps color="grey-8" icon="restart_alt" :label="t('admin.settings.resetRates')" :disable="busy" @click="resetRates" />
        </div>
      </q-form>
    </section>
  </div>
</template>

<script setup lang="ts">
import { reactive, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { CURRENCY_CODES, validateCurrencySettings, type CurrencyCode, type CurrencySettings } from '@/domain/currency';
import { useCurrencyStore } from '@/stores/currency';
import { useFeedback } from '@/composables/useFeedback';
import { currencySettings, formatDate, formatPrice } from '@/utils/format';
import { isApiError } from '@/services';

const { t } = useI18n();
const currency = useCurrencyStore();
const { ok, fail } = useFeedback();

const clone = (s: CurrencySettings): CurrencySettings => ({ ...s, rates: { ...s.rates }, enabled: [...s.enabled] });
const form = reactive<CurrencySettings>(clone(currencySettings.value));
const errors = ref<Record<string, string>>({});
const busy = ref(false);

function setRate(code: CurrencyCode, v: string | number | null): void {
  const n = typeof v === 'number' ? v : Number(v);
  form.rates[code] = Number.isFinite(n) ? n : 0;
}

function preview(code: CurrencyCode): string {
  const rate = code === 'IRT' ? form.rates.IRR / 10 : form.rates[code];
  return rate > 0 ? formatPrice(10, { code, rate }) : '—';
}

function localize(e: Record<string, string>): Record<string, string> {
  return Object.fromEntries(Object.entries(e).map(([k, v]) => [k, t(v)]));
}

async function save(): Promise<void> {
  const next = clone(form);
  next.rates.IRT = next.rates.IRR / 10;
  errors.value = localize(validateCurrencySettings(next));
  if (Object.keys(errors.value).length) return;
  busy.value = true;
  try {
    await currency.save(next);
    Object.assign(form, clone(currencySettings.value));
    ok(t('admin.settings.saved'));
  } catch (e) {
    if (isApiError(e)) errors.value = localize(e.fields);
    fail(e);
  } finally {
    busy.value = false;
  }
}

async function resetRates(): Promise<void> {
  busy.value = true;
  try {
    await currency.reset();
    Object.assign(form, clone(currencySettings.value));
    errors.value = {};
    ok(t('admin.settings.saved'));
  } catch (e) {
    fail(e);
  } finally {
    busy.value = false;
  }
}
</script>

<style scoped>
.rate-grid {
  display: grid;
  grid-template-columns: minmax(120px, 1.2fr) minmax(140px, 1.4fr) minmax(110px, 1fr) 70px 70px;
  gap: 12px;
}
@media (max-width: 600px) {
  .rate-grid {
    grid-template-columns: 1fr 1fr;
  }
}
</style>
