<template>
  <span class="status-badge" :class="'status-' + status" :data-test="'status-' + status">
    <q-icon :name="STATUS_ICONS[status]" size="14px" />
    {{ t('orderStatus.' + status) }}
  </span>
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import type { OrderStatus } from '@/types';
import { STATUS_ICONS } from '@/utils/orderUi';

defineProps<{ status: OrderStatus }>();
const { t } = useI18n();
</script>

<style scoped>
.status-badge {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 3px 10px;
  border-radius: 999px;
  font-size: 0.78rem;
  font-weight: 600;
  white-space: nowrap;
}
</style>
