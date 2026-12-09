<template>
  <span class="stock" :class="state">
    <q-icon :name="icon" size="14px" />
    {{ label }}
  </span>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { LOW_STOCK_THRESHOLD } from '@/domain/inventory';

const props = defineProps<{ stock: number }>();
const { t } = useI18n();
const state = computed(() => (props.stock <= 0 ? 'out' : props.stock <= LOW_STOCK_THRESHOLD ? 'low' : 'in'));
const icon = computed(() => (state.value === 'out' ? 'block' : state.value === 'low' ? 'hourglass_bottom' : 'check_circle'));
const label = computed(() =>
  state.value === 'out' ? t('shop.outOfStock') : state.value === 'low' ? t('shop.lowStock', { n: props.stock }) : t('shop.inStock'),
);
</script>

<style scoped>
.stock {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 0.78rem;
  font-weight: 500;
}
.in {
  color: #2b8a3e;
}
.low {
  color: #e8590c;
}
.out {
  color: #c92a2a;
}
</style>
