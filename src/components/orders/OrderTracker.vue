<template>
  <div class="tracker">
    <div v-if="order.status === 'cancelled'" class="cancelled row items-center q-pa-md">
      <q-icon name="cancel" color="negative" size="28px" class="q-mr-sm" />
      <div>
        <div class="text-weight-bold">{{ t('orderStatus.cancelled') }}</div>
        <div class="text-caption text-muted">{{ t('orders.cancelledInfo') }}</div>
      </div>
    </div>
    <div v-else class="steps" role="list" :aria-label="t('orders.tracking')">
      <div v-for="(s, i) in ORDER_FLOW" :key="s" class="step" :class="{ done: i <= currentIndex, current: i === currentIndex }" role="listitem">
        <div class="dot"><q-icon :name="STATUS_ICONS[s]" size="18px" /></div>
        <div class="label">{{ t('orderStatus.' + s) }}</div>
        <div v-if="reachedAt(s)" class="when text-caption text-muted">{{ formatDate(reachedAt(s)!, false) }}</div>
      </div>
    </div>

    <q-timeline color="primary" layout="dense" class="q-mt-lg">
      <q-timeline-entry
        v-for="(h, i) in [...order.history].reverse()"
        :key="i"
        :icon="STATUS_ICONS[h.status]"
        :color="STATUS_COLORS[h.status]"
        :title="t('orderStatus.' + h.status)"
        :subtitle="formatDate(h.at)"
      >
        <div v-if="h.note" class="text-body2">{{ h.note }}</div>
        <div v-if="showActor" class="text-caption text-muted">{{ t('orders.by', { name: h.byName }) }}</div>
      </q-timeline-entry>
    </q-timeline>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import type { Order, OrderStatus } from '@/types';
import { ORDER_FLOW } from '@/domain/orderStatus';
import { STATUS_COLORS, STATUS_ICONS } from '@/utils/orderUi';
import { formatDate } from '@/utils/format';

const props = withDefaults(defineProps<{ order: Order; showActor?: boolean }>(), { showActor: false });
const { t } = useI18n();
const currentIndex = computed(() => ORDER_FLOW.indexOf(props.order.status));

function reachedAt(s: OrderStatus): string | null {
  return props.order.history.find((h) => h.status === s)?.at ?? null;
}
</script>

<style scoped>
.steps {
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  gap: 4px;
  position: relative;
}
.step {
  text-align: center;
  position: relative;
  color: var(--aq-muted);
}
.step::before {
  content: '';
  position: absolute;
  top: 18px;
  inset-inline-start: -50%;
  width: 100%;
  height: 3px;
  background: var(--aq-border);
  z-index: 0;
}
.step:first-child::before {
  display: none;
}
.step.done::before {
  background: var(--aq-turquoise);
}
.dot {
  position: relative;
  z-index: 1;
  width: 38px;
  height: 38px;
  margin: 0 auto 6px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #fff;
  border: 2px solid var(--aq-border);
}
.step.done .dot {
  background: var(--aq-turquoise);
  border-color: var(--aq-turquoise);
  color: #fff;
}
.step.current .dot {
  box-shadow: 0 0 0 5px rgba(15, 159, 176, 0.18);
}
.step.done .label {
  color: var(--aq-text);
  font-weight: 600;
}
.label {
  font-size: 0.8rem;
}
@media (max-width: 599px) {
  .label {
    font-size: 0.68rem;
  }
  .when {
    display: none;
  }
}
.cancelled {
  background: #fff5f5;
  border-radius: 12px;
}
</style>
