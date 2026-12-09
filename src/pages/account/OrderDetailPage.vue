<template>
  <StateView :loading="loading" :error="error ? t('errors.orderNotFound') : false" :retry="load">
    <template v-if="order">
      <q-banner v-if="route.query.placed" rounded class="bg-green-1 text-green-10 q-mb-md" data-test="order-placed">
        <template #avatar><q-icon name="celebration" /></template>
        <div class="text-weight-bold">{{ t('orders.thankYou') }}</div>
        {{ t('orders.placedInfo', { email: order.email }) }}
      </q-banner>
      <div class="row items-center q-mb-md q-gutter-sm">
        <q-btn flat round icon="arrow_back" class="flip-rtl" :to="{ name: 'account-orders' }" :aria-label="t('common.back')" />
        <div>
          <div class="text-h6 text-weight-bold" data-test="order-number">#{{ order.number }}</div>
          <div class="text-caption text-muted">{{ formatDate(order.createdAt) }}</div>
        </div>
        <q-space />
        <OrderStatusBadge :status="order.status" data-test="order-status" />
        <q-btn v-if="customerCanCancel(order.status)" outline rounded no-caps color="negative" icon="cancel" :label="t('orders.cancel')" @click="cancel" />
      </div>
      <div class="row q-col-gutter-lg">
        <div class="col-12 col-md-7">
          <div class="aq-card q-pa-lg">
            <div class="text-subtitle1 text-weight-bold q-mb-md">{{ t('orders.tracking') }}</div>
            <OrderTracker :order="order" />
          </div>
        </div>
        <div class="col-12 col-md-5 column q-gutter-y-md">
          <div class="aq-card q-pa-lg">
            <div class="text-subtitle1 text-weight-bold q-mb-sm">{{ t('orders.items') }}</div>
            <OrderLines :order="order" />
          </div>
          <div class="aq-card q-pa-lg">
            <div class="text-subtitle1 text-weight-bold q-mb-sm">{{ t('checkout.shippingAddress') }}</div>
            <div>{{ order.address.fullName }}</div>
            <div class="text-muted">{{ order.address.line1 }}, {{ order.address.postalCode }} {{ order.address.city }}, {{ order.address.country }}</div>
            <div class="text-muted">{{ order.address.phone }}</div>
            <q-separator class="q-my-md" />
            <div class="row justify-between">
              <span class="text-muted">{{ t('checkout.payment') }}</span>
              <span>{{ t('payment.' + order.payment.method) }} · {{ t('paymentStatus.' + order.payment.status) }}</span>
            </div>
            <div v-if="order.customerNote" class="q-mt-sm text-caption text-muted">“{{ order.customerNote }}”</div>
          </div>
        </div>
      </div>
    </template>
  </StateView>
</template>

<script setup lang="ts">
import { onMounted, ref, watch } from 'vue';
import { useQuasar } from 'quasar';
import { useI18n } from 'vue-i18n';
import { useRoute } from 'vue-router';
import type { Order } from '@/types';
import StateView from '@/components/common/StateView.vue';
import OrderStatusBadge from '@/components/orders/OrderStatusBadge.vue';
import OrderTracker from '@/components/orders/OrderTracker.vue';
import OrderLines from '@/components/orders/OrderLines.vue';
import { useApi } from '@/services';
import { customerCanCancel } from '@/domain/orderStatus';
import { useCatalogStore } from '@/stores/catalog';
import { useFeedback } from '@/composables/useFeedback';
import { formatDate } from '@/utils/format';

const props = defineProps<{ id: string }>();
const $q = useQuasar();
const { t } = useI18n();
const route = useRoute();
const api = useApi();
const catalog = useCatalogStore();
const { fail, ok } = useFeedback();
const order = ref<Order | null>(null);
const loading = ref(true);
const error = ref(false);

async function load(): Promise<void> {
  loading.value = true;
  try {
    order.value = await api.orders.getMine(props.id);
    error.value = false;
  } catch {
    error.value = true;
  } finally {
    loading.value = false;
  }
}

function cancel(): void {
  $q.dialog({
    title: t('orders.cancel'),
    message: t('orders.cancelConfirm'),
    cancel: { flat: true, label: t('common.back') },
    ok: { label: t('orders.cancel'), color: 'negative', unelevated: true },
  }).onOk(() => {
    void (async () => {
    try {
      order.value = await api.orders.cancelMine(props.id);
      await catalog.load(true);
      ok(t('orders.cancelled'));
    } catch (e) {
      fail(e);
    }
  })();
  });
}

watch(() => props.id, load);
onMounted(() => {
  void load();
  void catalog.ensureThumbnails();
});
</script>
