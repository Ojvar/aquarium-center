<template>
  <StateView :loading="loading" :error="error" :retry="load" :empty="!orders.length" empty-icon="receipt_long" :empty-title="t('orders.empty')" :empty-text="t('orders.emptyHint')">
    <div class="column q-gutter-md">
      <router-link v-for="o in orders" :key="o.id" :to="{ name: 'account-order', params: { id: o.id } }" class="aq-card order-row q-pa-md" :data-test="'order-' + o.number">
        <div class="row items-center q-col-gutter-md">
          <div class="col-12 col-sm-4">
            <div class="text-weight-bold">#{{ o.number }}</div>
            <div class="text-caption text-muted">{{ formatDate(o.createdAt) }}</div>
          </div>
          <div class="col-6 col-sm-3"><OrderStatusBadge :status="o.status" /></div>
          <div class="col-6 col-sm-3 text-caption text-muted">{{ t('orders.itemCount', { n: formatNumber(o.lines.reduce((s, l) => s + l.quantity, 0)) }) }}</div>
          <div class="col-12 col-sm-2 text-weight-bold tabular text-end">{{ formatPrice(o.total, orderCurrency(o)) }}</div>
        </div>
      </router-link>
    </div>
    <template #empty-action>
      <q-btn unelevated rounded no-caps color="primary" icon="storefront" :label="t('home.ctaShop')" :to="{ name: 'shop' }" />
    </template>
  </StateView>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import type { Order } from '@/types';
import StateView from '@/components/common/StateView.vue';
import OrderStatusBadge from '@/components/orders/OrderStatusBadge.vue';
import { useApi } from '@/services';
import { orderCurrency } from '@/domain/currency';
import { formatDate, formatNumber, formatPrice } from '@/utils/format';

const { t } = useI18n();
const api = useApi();
const orders = ref<Order[]>([]);
const loading = ref(true);
const error = ref(false);

async function load(): Promise<void> {
  loading.value = true;
  try {
    orders.value = await api.orders.mine();
    error.value = false;
  } catch {
    error.value = true;
  } finally {
    loading.value = false;
  }
}
onMounted(load);
</script>

<style scoped>
.order-row {
  display: block;
  color: inherit;
  text-decoration: none;
  transition: box-shadow 0.15s;
}
.order-row:hover {
  box-shadow: var(--aq-shadow-lg);
}
.text-end {
  text-align: end;
}
</style>
