<template>
  <q-list separator>
    <q-item v-for="line in order.lines" :key="line.key" class="q-px-none">
      <q-item-section avatar>
        <q-avatar rounded size="52px" class="studio">
          <img v-if="imageFor(line)" :src="imageFor(line)!" alt="" />
          <q-icon v-else name="crop_square" color="primary" />
        </q-avatar>
      </q-item-section>
      <q-item-section>
        <q-item-label class="text-weight-medium">{{ lineName(line) }}</q-item-label>
        <q-item-label caption>{{ line.sku }} · {{ formatPrice(line.unitPrice) }} × {{ formatNumber(line.quantity) }}</q-item-label>
      </q-item-section>
      <q-item-section side class="tabular text-weight-bold text-dark">{{ formatPrice(line.total) }}</q-item-section>
    </q-item>
    <q-item class="q-px-none column">
      <div class="row justify-between"><span class="text-muted">{{ t('cart.subtotal') }}</span><span class="tabular">{{ formatPrice(order.subtotal) }}</span></div>
      <div v-if="order.discountTotal > 0" class="row justify-between text-positive">
        <span>{{ t('cart.savings') }}</span><span class="tabular">−{{ formatPrice(order.discountTotal) }}</span>
      </div>
      <div class="row justify-between">
        <span class="text-muted">{{ t('cart.shipping') }}</span>
        <span class="tabular">{{ order.shipping === 0 ? t('cart.free') : formatPrice(order.shipping) }}</span>
      </div>
      <div class="row justify-between text-weight-bold text-subtitle1 q-mt-xs">
        <span>{{ t('cart.total') }}</span><span class="tabular">{{ formatPrice(order.total) }}</span>
      </div>
    </q-item>
  </q-list>
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import type { Order, OrderLine } from '@/types';
import { useCatalogStore } from '@/stores/catalog';
import { formatNumber, formatPrice, productName } from '@/utils/format';

defineProps<{ order: Order }>();
const { t } = useI18n();
const catalog = useCatalogStore();

function imageFor(line: OrderLine): string | null {
  const p = line.productId ? catalog.get(line.productId) : undefined;
  return p ? catalog.imageOf(p) : null;
}

/** Localized current name when the product still exists; snapshot otherwise. */
function lineName(line: OrderLine): string {
  if (line.kind === 'tank' && line.tank) {
    return t('cart.tankLine', { w: line.tank.width, h: line.tank.height, d: line.tank.depth, style: t('tankStyles.' + line.tank.style) });
  }
  const p = line.productId ? catalog.get(line.productId) : undefined;
  return p && p.name === line.name ? productName(p) : line.name;
}
</script>
