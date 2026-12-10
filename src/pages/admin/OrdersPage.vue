<template>
  <div>
    <div class="row items-center q-mb-md q-col-gutter-sm">
      <div class="col-12 col-md">
        <h1 class="aq-page-title">{{ t('admin.orders.title') }}</h1>
        <div class="aq-subtitle">{{ t('admin.orders.subtitle') }}</div>
      </div>
      <div class="col-12 col-md-auto row q-gutter-sm">
        <q-input v-model="search" dense outlined rounded clearable debounce="200" :placeholder="t('admin.orders.searchPlaceholder')" maxlength="60" style="min-width: 240px" data-test="admin-order-search">
          <template #prepend><q-icon name="search" /></template>
        </q-input>
        <q-select v-model="status" dense outlined rounded emit-value map-options :options="statusOptions" style="min-width: 160px" />
      </div>
    </div>
    <q-table
      flat
      bordered
      row-key="id"
      :rows="orders"
      :columns="columns"
      :loading="loading"
      :pagination="{ rowsPerPage: 15 }"
      :no-data-label="t('admin.orders.none')"
      :rows-per-page-label="t('common.rowsPerPage')"
      @row-click="(_e: Event, row: Order) => open(row)"
    >
      <template #body-cell-number="p">
        <q-td :props="p" class="text-weight-bold cursor-pointer" :data-test="'admin-order-' + p.row.number">#{{ p.row.number }}</q-td>
      </template>
      <template #body-cell-customer="p">
        <q-td :props="p">
          <div>{{ p.row.customerName }}</div>
          <div class="text-caption text-muted">{{ p.row.email }}</div>
        </q-td>
      </template>
      <template #body-cell-status="p">
        <q-td :props="p"><OrderStatusBadge :status="p.row.status" /></q-td>
      </template>
    </q-table>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import type { QTableColumn } from 'quasar';
import { useI18n } from 'vue-i18n';
import { useRouter } from 'vue-router';
import type { Order, OrderStatus } from '@/types';
import OrderStatusBadge from '@/components/orders/OrderStatusBadge.vue';
import { ALL_STATUSES } from '@/domain/orderStatus';
import { useApi } from '@/services';
import { useFeedback } from '@/composables/useFeedback';
import { orderCurrency } from '@/domain/currency';
import { formatDate, formatPrice, formatNumber } from '@/utils/format';

const { t } = useI18n();
const router = useRouter();
const api = useApi();
const { fail } = useFeedback();
const orders = ref<Order[]>([]);
const loading = ref(true);
const search = ref('');
const status = ref<OrderStatus | 'all'>('all');

const statusOptions = computed(() => [{ value: 'all', label: t('admin.orders.allStatuses') }, ...ALL_STATUSES.map((s) => ({ value: s, label: t('orderStatus.' + s) }))]);
const columns = computed<QTableColumn<Order>[]>(() => [
  { name: 'number', label: t('admin.orders.number'), field: 'number', align: 'left', sortable: true },
  { name: 'date', label: t('admin.orders.date'), field: 'createdAt', align: 'left', sortable: true, format: (v: string) => formatDate(v) },
  { name: 'customer', label: t('admin.orders.customer'), field: 'customerName', align: 'left', sortable: true },
  { name: 'items', label: t('admin.orders.items'), field: (r) => r.lines.reduce((s, l) => s + l.quantity, 0), align: 'center', format: (v: number) => formatNumber(v) },
  { name: 'payment', label: t('checkout.payment'), field: (r) => t('payment.' + r.payment.method) + ' · ' + t('paymentStatus.' + r.payment.status), align: 'left' },
  { name: 'total', label: t('cart.total'), field: 'total', align: 'right', sortable: true, format: (v: number, row: Order) => formatPrice(v, orderCurrency(row)) },
  { name: 'status', label: t('admin.orders.status'), field: 'status', align: 'center', sortable: true },
]);

async function load(): Promise<void> {
  loading.value = true;
  try {
    orders.value = await api.orders.list({ search: search.value ?? '', status: status.value });
  } catch (e) {
    fail(e);
  } finally {
    loading.value = false;
  }
}

function open(o: Order): void {
  void router.push({ name: 'admin-order', params: { id: o.id } });
}

watch([search, status], load);
onMounted(load);
</script>
