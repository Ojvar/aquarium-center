<template>
  <div class="price-display tabular" :class="'size-' + size">
    <span class="now">{{ formatPrice(now) }}</span>
    <span v-if="discount > 0" class="was">{{ formatPrice(price) }}</span>
    <q-badge v-if="discount > 0 && showBadge" color="negative" class="q-ml-xs" :label="'−' + formatPercent(discount)" />
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { effectivePrice } from '@/domain/pricing';
import { formatPercent, formatPrice } from '@/utils/format';

const props = withDefaults(defineProps<{ price: number; discount?: number; size?: 'sm' | 'md' | 'lg'; showBadge?: boolean }>(), {
  discount: 0,
  size: 'md',
  showBadge: true,
});
const now = computed(() => effectivePrice({ price: props.price, discountPercent: props.discount }));
</script>

<style scoped>
.price-display {
  display: inline-flex;
  align-items: baseline;
  flex-wrap: wrap;
  gap: 6px;
}
.now {
  font-weight: 700;
  color: var(--aq-navy);
}
body.body--dark .now {
  color: #e6fcff;
}
.was {
  text-decoration: line-through;
  color: var(--aq-muted);
  font-size: 0.85em;
}
.size-sm .now {
  font-size: 0.95rem;
}
.size-md .now {
  font-size: 1.1rem;
}
.size-lg .now {
  font-size: 1.7rem;
}
</style>
