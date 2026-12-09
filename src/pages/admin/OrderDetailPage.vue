<template>
  <StateView :loading="loading" :error="error ? t('errors.orderNotFound') : false" :retry="load">
    <template v-if="order">
      <div class="row items-center q-mb-md q-gutter-sm">
        <q-btn flat round icon="arrow_back" class="flip-rtl" :to="{ name: 'admin-orders' }" :aria-label="t('common.back')" />
        <div>
          <h1 class="aq-page-title">#{{ order.number }}</h1>
          <div class="aq-subtitle">{{ formatDate(order.createdAt) }}</div>
        </div>
        <q-space />
        <OrderStatusBadge :status="order.status" data-test="admin-order-status" />
      </div>
      <div class="row q-col-gutter-lg">
        <div class="col-12 col-lg-8 column q-gutter-y-lg">
          <section class="aq-card q-pa-lg">
            <div class="text-subtitle1 text-weight-bold q-mb-sm">{{ t('admin.orders.updateStatus') }}</div>
            <div v-if="next.length" class="column q-gutter-sm">
              <q-input v-model="statusNote" outlined dense maxlength="300" :label="t('admin.orders.statusNote')" :hint="t('admin.orders.statusNoteHint')" />
              <div class="row q-gutter-sm">
                <q-btn
                  v-for="s in next"
                  :key="s"
                  unelevated
                  rounded
                  no-caps
                  :color="s === 'cancelled' ? 'negative' : 'primary'"
                  :outline="s === 'cancelled'"
                  :icon="STATUS_ICONS[s]"
                  :label="t('admin.orders.markAs', { status: t('orderStatus.' + s) })"
                  :loading="busy === s"
                  :data-test="'set-status-' + s"
                  @click="setStatus(s)"
                />
              </div>
            </div>
            <div v-else class="text-muted">{{ t('admin.orders.final') }}</div>
          </section>
          <section class="aq-card q-pa-lg">
            <div class="text-subtitle1 text-weight-bold q-mb-md">{{ t('admin.orders.history') }}</div>
            <OrderTracker :order="order" show-actor />
          </section>
          <section class="aq-card q-pa-lg">
            <div class="text-subtitle1 text-weight-bold q-mb-sm">{{ t('orders.items') }}</div>
            <OrderLines :order="order" />
          </section>
        </div>
        <div class="col-12 col-lg-4 column q-gutter-y-lg">
          <section class="aq-card q-pa-lg">
            <div class="text-subtitle1 text-weight-bold q-mb-sm">{{ t('admin.orders.customer') }}</div>
            <div class="text-weight-medium">{{ order.customerName }}</div>
            <div class="text-muted">{{ order.email }}</div>
            <q-separator class="q-my-md" />
            <div class="text-caption text-muted">{{ t('checkout.shippingAddress') }}</div>
            <div>{{ order.address.fullName }} · {{ order.address.phone }}</div>
            <div class="text-muted">{{ order.address.line1 }}, {{ order.address.postalCode }} {{ order.address.city }}, {{ order.address.country }}</div>
            <q-separator class="q-my-md" />
            <div class="row justify-between"><span class="text-muted">{{ t('checkout.payment') }}</span><span>{{ t('payment.' + order.payment.method) }}</span></div>
            <div class="row justify-between"><span class="text-muted">{{ t('admin.orders.paymentStatus') }}</span><span>{{ t('paymentStatus.' + order.payment.status) }}</span></div>
            <div class="row justify-between"><span class="text-muted">{{ t('admin.orders.reference') }}</span><span class="text-caption">{{ order.payment.reference }}</span></div>
            <div v-if="order.customerNote" class="q-mt-md">
              <div class="text-caption text-muted">{{ t('checkout.note') }}</div>
              <div>“{{ order.customerNote }}”</div>
            </div>
          </section>
          <section class="aq-card q-pa-lg">
            <div class="text-subtitle1 text-weight-bold">{{ t('admin.orders.internalNotes') }}</div>
            <div class="text-caption text-muted q-mb-sm">{{ t('admin.orders.internalHint') }}</div>
            <div v-for="n in [...order.notes].reverse()" :key="n.id" class="note q-pa-sm q-mb-sm">
              <div>{{ n.text }}</div>
              <div class="text-caption text-muted">{{ n.byName }} · {{ formatDate(n.at) }}</div>
            </div>
            <q-form ref="noteForm" greedy class="q-mt-sm" @submit="addNote">
              <q-input v-model="noteText" outlined dense autogrow type="textarea" maxlength="500" :label="t('admin.orders.addNote')" :rules="[rule(isRequired)]" lazy-rules data-test="note-input" />
              <div class="row justify-end"><q-btn type="submit" flat no-caps color="primary" icon="note_add" :label="t('admin.orders.saveNote')" data-test="note-save" /></div>
            </q-form>
          </section>
        </div>
      </div>
    </template>
  </StateView>
</template>

<script setup lang="ts">
import type { QForm } from 'quasar';
import { computed, onMounted, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import type { Order, OrderStatus } from '@/types';
import StateView from '@/components/common/StateView.vue';
import OrderStatusBadge from '@/components/orders/OrderStatusBadge.vue';
import OrderTracker from '@/components/orders/OrderTracker.vue';
import OrderLines from '@/components/orders/OrderLines.vue';
import { TRANSITIONS } from '@/domain/orderStatus';
import { isRequired } from '@/domain/validation';
import { useApi } from '@/services';
import { useCatalogStore } from '@/stores/catalog';
import { useFeedback, useRules } from '@/composables/useFeedback';
import { STATUS_ICONS } from '@/utils/orderUi';
import { formatDate } from '@/utils/format';

const props = defineProps<{ id: string }>();
const { t } = useI18n();
const api = useApi();
const catalog = useCatalogStore();
const { fail, ok } = useFeedback();
const rule = useRules();
const order = ref<Order | null>(null);
const loading = ref(true);
const error = ref(false);
const busy = ref<OrderStatus | null>(null);
const statusNote = ref('');
const noteText = ref('');
const noteForm = ref<QForm | null>(null);

const next = computed(() => (order.value ? TRANSITIONS[order.value.status] : []));

async function load(): Promise<void> {
  loading.value = true;
  try {
    order.value = await api.orders.get(props.id);
    error.value = false;
  } catch {
    error.value = true;
  } finally {
    loading.value = false;
  }
}

async function setStatus(s: OrderStatus): Promise<void> {
  busy.value = s;
  try {
    order.value = await api.orders.updateStatus(props.id, s, statusNote.value.trim() || undefined);
    statusNote.value = '';
    if (s === 'cancelled') await catalog.load(true);
    ok(t('admin.orders.statusUpdated', { status: t('orderStatus.' + s) }));
  } catch (e) {
    fail(e);
  } finally {
    busy.value = null;
  }
}

async function addNote(): Promise<void> {
  try {
    order.value = await api.orders.addNote(props.id, noteText.value.trim());
    noteText.value = '';
    noteForm.value?.resetValidation();
  } catch (e) {
    fail(e);
  }
}

watch(() => props.id, load);
onMounted(() => {
  void load();
  void catalog.ensureThumbnails();
});
</script>

<style scoped>
.note {
  background: #fff9db;
  border-radius: 10px;
  border-inline-start: 3px solid #fab005;
}
</style>
