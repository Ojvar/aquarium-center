<template>
  <q-card flat class="design-card aq-card" :data-test="'design-card-' + entryId">
    <component :is="to ? 'router-link' : 'div'" :to="to" class="thumb-link">
      <div class="thumb">
        <img v-if="image" :src="image" :alt="title" loading="lazy" />
        <div v-else class="absolute-full flex flex-center ocean-gradient">
          <q-spinner-puff color="white" size="36px" />
        </div>
        <div class="chips">
          <slot name="chips" />
        </div>
      </div>
    </component>
    <q-card-section class="q-pb-sm">
      <div class="row items-start no-wrap">
        <div class="col">
          <div class="text-subtitle1 text-weight-bold ellipsis">{{ title }}</div>
          <div class="text-caption text-muted ellipsis">{{ subtitle }}</div>
        </div>
        <div class="price tabular text-weight-bold">{{ formatPrice(price) }}</div>
      </div>
    </q-card-section>
    <q-card-actions class="q-pt-none">
      <slot name="actions" />
    </q-card-actions>
  </q-card>
</template>

<script setup lang="ts">
import { computed, onMounted, watch } from 'vue';
import type { RouteLocationRaw } from 'vue-router';
import type { AquariumDesign } from '@/types';
import { useDesignThumbsStore } from '@/stores/designThumbs';
import { useCatalogStore } from '@/stores/catalog';
import { computePriceLines, sumLines } from '@/utils/pricing';
import { formatPrice } from '@/utils/format';

const props = defineProps<{
  design: AquariumDesign;
  title: string;
  subtitle: string;
  entryId: string;
  to?: RouteLocationRaw | undefined;
}>();
const thumbs = useDesignThumbsStore();
const catalog = useCatalogStore();
const image = computed(() => thumbs.get(props.design));
const price = computed(() => sumLines(computePriceLines(props.design, (id) => catalog.get(id), catalog.tankPresets)));

onMounted(() => thumbs.request(props.design));
watch(
  () => props.design.updatedAt,
  () => thumbs.request(props.design),
);
</script>

<style scoped>
.design-card {
  overflow: hidden;
  height: 100%;
  display: flex;
  flex-direction: column;
}
.thumb-link {
  display: block;
}
.thumb {
  position: relative;
  aspect-ratio: 16 / 10;
  background: #0b2236;
  overflow: hidden;
}
.thumb img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 0.4s ease;
}
.design-card:hover .thumb img {
  transform: scale(1.04);
}
.chips {
  position: absolute;
  top: 10px;
  inset-inline-start: 10px;
  display: flex;
  gap: 6px;
}
.price {
  color: var(--aq-turquoise);
  white-space: nowrap;
  margin-inline-start: 8px;
}
</style>
