<template>
  <div class="product-image" :class="{ studio: !uploaded, rounded }" :style="{ aspectRatio: ratio }">
    <img v-if="src" :src="src" :alt="alt" loading="lazy" :class="uploaded ? 'cover' : 'contain'" />
    <q-skeleton v-else type="rect" class="absolute-full" animation="fade" />
    <slot />
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import type { CatalogItem } from '@/types';
import { useCatalogStore } from '@/stores/catalog';
import { productName } from '@/utils/format';

const props = withDefaults(defineProps<{ product: CatalogItem; ratio?: string; rounded?: boolean; index?: number }>(), {
  ratio: '1 / 1',
  rounded: true,
  index: 0,
});
const catalog = useCatalogStore();
const uploaded = computed(() => !!props.product.images[props.index]);
const src = computed(() => props.product.images[props.index] ?? catalog.renderedImageOf(props.product));
const alt = computed(() => productName(props.product));
</script>

<style scoped>
.product-image {
  position: relative;
  width: 100%;
  overflow: hidden;
}
.rounded {
  border-radius: 14px;
}
img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}
img.contain {
  object-fit: contain;
  padding: 8%;
  z-index: 1;
}
img.cover {
  object-fit: cover;
}
</style>
