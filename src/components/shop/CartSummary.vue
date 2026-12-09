<template>
  <div class="aq-card q-pa-lg summary">
    <div class="text-h6 text-weight-bold q-mb-md">{{ t('cart.summary') }}</div>
    <div class="row justify-between q-mb-xs"><span class="text-muted">{{ t('cart.items', { n: formatNumber(totals.itemCount) }) }}</span><span class="tabular">{{ formatPrice(totals.subtotal + totals.discountTotal) }}</span></div>
    <div v-if="totals.discountTotal > 0" class="row justify-between q-mb-xs text-positive">
      <span>{{ t('cart.savings') }}</span><span class="tabular">−{{ formatPrice(totals.discountTotal) }}</span>
    </div>
    <div class="row justify-between q-mb-xs">
      <span class="text-muted">{{ t('cart.shipping') }}</span>
      <span class="tabular">{{ totals.shipping === 0 ? t('cart.free') : formatPrice(totals.shipping) }}</span>
    </div>
    <div v-if="totals.shipping > 0 && totals.itemCount > 0" class="free-hint q-my-sm">
      <q-linear-progress rounded size="6px" :value="Math.min(1, totals.subtotal / FREE_SHIPPING_THRESHOLD)" color="primary" track-color="grey-3" />
      <div class="text-caption text-muted q-mt-xs">{{ t('cart.freeShippingHint', { amount: formatPrice(FREE_SHIPPING_THRESHOLD - totals.subtotal) }) }}</div>
    </div>
    <q-separator class="q-my-md" />
    <div class="row justify-between items-baseline">
      <span class="text-subtitle1 text-weight-bold">{{ t('cart.total') }}</span>
      <span class="text-h5 text-weight-bold tabular" data-test="cart-total">{{ formatPrice(totals.total) }}</span>
    </div>
    <div class="text-caption text-muted q-mb-md">{{ t('cart.taxNote') }}</div>
    <slot />
  </div>
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import type { CartTotals } from '@/types';
import { FREE_SHIPPING_THRESHOLD } from '@/domain/pricing';
import { formatNumber, formatPrice } from '@/utils/format';

defineProps<{ totals: CartTotals }>();
const { t } = useI18n();
</script>
