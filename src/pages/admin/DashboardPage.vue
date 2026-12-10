<template>
  <StateView :loading="loading" :error="error" :retry="load">
    <template v-if="stats">
      <div class="row items-center q-mb-lg">
        <div>
          <h1 class="aq-page-title">{{ t('admin.dashboard.title') }}</h1>
          <div class="aq-subtitle">{{ t('admin.dashboard.subtitle') }}</div>
        </div>
        <q-space />
        <q-btn flat no-caps color="grey-8" icon="restart_alt" :label="t('admin.dashboard.resetDemo')" @click="resetDemo" />
      </div>
      <div class="kpis q-mb-lg">
        <div v-for="k in kpis" :key="k.key" class="aq-card kpi q-pa-md" :data-test="'kpi-' + k.key">
          <div class="row items-center no-wrap">
            <div class="kpi-icon"><q-icon :name="k.icon" size="22px" /></div>
            <div class="q-ml-md">
              <div class="text-caption text-muted">{{ t('admin.dashboard.' + k.key) }}</div>
              <div class="text-h5 text-weight-bold tabular">{{ k.value }}</div>
            </div>
          </div>
        </div>
      </div>
      <div class="row q-col-gutter-lg">
        <div class="col-12 col-lg-8">
          <div class="aq-card q-pa-lg q-mb-lg">
            <div class="text-subtitle1 text-weight-bold">{{ t('admin.dashboard.revenue14') }}</div>
            <div class="chart q-mt-md" role="img" :aria-label="t('admin.dashboard.revenue14')">
              <div v-for="d in stats.revenueByDay" :key="d.day" class="bar-wrap">
                <div class="bar" :style="{ height: Math.max(2, (d.revenue / maxDay) * 100) + '%' }"><q-tooltip>{{ formatDate(d.day, false) }} · {{ formatPrice(d.revenue) }}</q-tooltip></div>
                <div class="bar-label">{{ new Date(d.day).getUTCDate() }}</div>
              </div>
            </div>
          </div>
          <div class="aq-card q-pa-lg">
            <div class="row items-center q-mb-sm">
              <div class="text-subtitle1 text-weight-bold">{{ t('admin.dashboard.recent') }}</div>
              <q-space />
              <q-btn flat dense no-caps color="primary" :label="t('common.viewAll')" :to="{ name: 'admin-orders' }" />
            </div>
            <q-list separator>
              <q-item v-for="o in stats.recent" :key="o.id" clickable :to="{ name: 'admin-order', params: { id: o.id } }">
                <q-item-section>
                  <q-item-label class="text-weight-medium">#{{ o.number }} · {{ o.customerName }}</q-item-label>
                  <q-item-label caption>{{ formatDate(o.createdAt) }}</q-item-label>
                </q-item-section>
                <q-item-section side><OrderStatusBadge :status="o.status" /></q-item-section>
                <q-item-section side class="tabular text-weight-bold text-dark">{{ formatPrice(o.total, orderCurrency(o)) }}</q-item-section>
              </q-item>
            </q-list>
          </div>
        </div>
        <div class="col-12 col-lg-4 column q-gutter-y-lg">
          <div class="aq-card q-pa-lg">
            <div class="text-subtitle1 text-weight-bold q-mb-sm">{{ t('admin.dashboard.byStatus') }}</div>
            <div v-for="s in ALL_STATUSES" :key="s" class="row items-center q-py-xs">
              <OrderStatusBadge :status="s" />
              <q-space />
              <span class="tabular text-weight-bold">{{ formatNumber(stats.byStatus[s]) }}</span>
            </div>
          </div>
          <div class="aq-card q-pa-lg">
            <div class="text-subtitle1 text-weight-bold q-mb-sm">{{ t('admin.dashboard.bestSellers') }}</div>
            <q-list dense>
              <q-item v-for="(b, i) in stats.bestSellers" :key="b.productId" class="q-px-none">
                <q-item-section avatar><q-avatar size="26px" color="grey-2" text-color="secondary" class="text-caption text-weight-bold">{{ i + 1 }}</q-avatar></q-item-section>
                <q-item-section><q-item-label lines="1">{{ nameOf(b.productId, b.name) }}</q-item-label><q-item-label caption>{{ t('admin.dashboard.sold', { n: formatNumber(b.quantity) }) }}</q-item-label></q-item-section>
                <q-item-section side class="tabular">{{ formatPrice(b.revenue) }}</q-item-section>
              </q-item>
            </q-list>
          </div>
          <div class="aq-card q-pa-lg" data-test="low-stock">
            <div class="row items-center q-mb-sm">
              <q-icon name="warning" color="warning" class="q-mr-xs" />
              <div class="text-subtitle1 text-weight-bold">{{ t('admin.dashboard.lowStock') }}</div>
            </div>
            <div v-if="!stats.lowStock.length" class="text-muted">{{ t('admin.dashboard.stockOk') }}</div>
            <q-list dense>
              <q-item v-for="p in stats.lowStock" :key="p.id" clickable :to="{ name: 'admin-product-edit', params: { id: p.id } }" class="q-px-none">
                <q-item-section><q-item-label lines="1">{{ productName(p) }}</q-item-label></q-item-section>
                <q-item-section side><q-badge :color="p.stock === 0 ? 'negative' : 'orange'" :label="t('admin.dashboard.left', { n: formatNumber(p.stock) })" /></q-item-section>
              </q-item>
            </q-list>
          </div>
        </div>
      </div>
    </template>
  </StateView>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useQuasar } from 'quasar';
import { useI18n } from 'vue-i18n';
import StateView from '@/components/common/StateView.vue';
import OrderStatusBadge from '@/components/orders/OrderStatusBadge.vue';
import { useApi } from '@/services';
import type { DashboardStats } from '@/services/api/orders';
import { ALL_STATUSES } from '@/domain/orderStatus';
import { useCatalogStore } from '@/stores/catalog';
import { useFeedback } from '@/composables/useFeedback';
import { orderCurrency } from '@/domain/currency';
import { formatDate, formatNumber, formatPrice, productName } from '@/utils/format';

const $q = useQuasar();
const { t } = useI18n();
const api = useApi();
const catalog = useCatalogStore();
const { fail, ok } = useFeedback();
const stats = ref<DashboardStats | null>(null);
const loading = ref(true);
const error = ref(false);

const maxDay = computed(() => Math.max(1, ...(stats.value?.revenueByDay.map((d) => d.revenue) ?? [1])));
const kpis = computed(() => {
  const s = stats.value;
  if (!s) return [];
  return [
    { key: 'orders', icon: 'receipt_long', value: formatNumber(s.orderCount) },
    { key: 'revenue', icon: 'payments', value: formatPrice(s.revenue) },
    { key: 'average', icon: 'functions', value: formatPrice(s.averageOrder) },
    { key: 'open', icon: 'pending_actions', value: formatNumber(s.openOrders) },
    { key: 'customers', icon: 'group', value: formatNumber(s.customerCount) },
  ];
});

function nameOf(id: string, fallback: string): string {
  const p = catalog.get(id);
  return p ? productName(p) : fallback;
}

async function load(): Promise<void> {
  loading.value = true;
  try {
    stats.value = await api.orders.dashboard();
    error.value = false;
  } catch {
    error.value = true;
  } finally {
    loading.value = false;
  }
}

function resetDemo(): void {
  $q.dialog({
    title: t('admin.dashboard.resetDemo'),
    message: t('admin.dashboard.resetConfirm'),
    cancel: { flat: true, label: t('common.cancel') },
    ok: { label: t('admin.dashboard.resetDemo'), color: 'negative', unelevated: true },
  }).onOk(() => {
    void (async () => {
    try {
      await api.resetDemo();
      window.location.reload();
      ok(t('admin.dashboard.resetDone'));
    } catch (e) {
      fail(e);
    }
  })();
  });
}

onMounted(load);
</script>

<style scoped>
.kpis {
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  gap: 14px;
}
@media (max-width: 1199px) {
  .kpis {
    grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
  }
}
.kpi-icon {
  width: 44px;
  height: 44px;
  border-radius: 12px;
  background: var(--aq-foam);
  color: var(--aq-turquoise);
  display: flex;
  align-items: center;
  justify-content: center;
}
.chart {
  height: 180px;
  display: flex;
  align-items: flex-end;
  gap: 6px;
}
.bar-wrap {
  flex: 1;
  height: 100%;
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  align-items: center;
}
.bar {
  width: 100%;
  border-radius: 6px 6px 2px 2px;
  background: linear-gradient(180deg, #3ddbd9, #0f9fb0);
  min-height: 2px;
}
.bar-label {
  font-size: 0.68rem;
  color: var(--aq-muted);
  margin-top: 4px;
}
</style>
