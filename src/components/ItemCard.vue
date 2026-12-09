<template>
  <q-card
    flat
    class="item-card cursor-pointer"
    draggable="true"
    tabindex="0"
    role="button"
    :aria-label="`Add ${item.name}`"
    @dragstart="onDragStart"
    @click="emit('add', item.id)"
    @keydown.enter="emit('add', item.id)"
  >
    <div class="thumb">
      <img v-if="thumbnail" :src="thumbnail" :alt="item.name" draggable="false" />
      <q-icon v-else :name="icon" size="34px" :style="{ color: item.color }" />
      <q-btn
        round
        dense
        unelevated
        size="sm"
        color="primary"
        text-color="dark"
        icon="add"
        class="add-btn"
        tabindex="-1"
        @click.stop="emit('add', item.id)"
      />
    </div>
    <div class="q-px-sm q-pt-xs q-pb-sm">
      <div class="name ellipsis">{{ item.name }}</div>
      <div class="row items-center justify-between">
        <span class="price-tag text-primary">{{ formatPrice(item.price) }}</span>
        <span class="text-caption text-muted">{{ sizeLabel }}</span>
      </div>
    </div>
    <q-tooltip :delay="600" max-width="240px">{{ item.description }}</q-tooltip>
  </q-card>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import type { CatalogItem } from '@/types';
import { CATEGORIES } from '@/data/catalog';
import { formatPrice } from '@/utils/format';
import { DRAG_MIME } from '@/utils/dnd';

const props = defineProps<{ item: CatalogItem; thumbnail?: string | undefined }>();
const emit = defineEmits<{ add: [catalogId: string] }>();

const icon = computed(
  () => CATEGORIES.find((c) => c.id === props.item.category)?.icon ?? 'category',
);
const sizeLabel = computed(() => {
  const s = props.item.defaultSize;
  return `${Math.round(s.x)}×${Math.round(s.y)} cm`;
});

function onDragStart(e: DragEvent): void {
  if (!e.dataTransfer) return;
  e.dataTransfer.setData(DRAG_MIME, props.item.id);
  e.dataTransfer.effectAllowed = 'copy';
}
</script>

<style scoped>
.item-card {
  background: rgba(255, 255, 255, 0.035);
  border: 1px solid rgba(144, 224, 239, 0.1);
  border-radius: 12px;
  overflow: hidden;
  transition:
    transform 0.15s ease,
    border-color 0.15s ease,
    background 0.15s ease;
}
.item-card:hover,
.item-card:focus-visible {
  transform: translateY(-2px);
  border-color: rgba(99, 230, 190, 0.45);
  background: rgba(99, 230, 190, 0.06);
  outline: none;
}
.thumb {
  position: relative;
  height: 92px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: radial-gradient(circle at 50% 40%, rgba(34, 184, 207, 0.22), transparent 70%);
}
.thumb img {
  max-width: 100%;
  max-height: 100%;
  object-fit: contain;
  pointer-events: none;
}
.add-btn {
  position: absolute;
  right: 6px;
  bottom: 6px;
  opacity: 0.85;
}
.name {
  font-size: 0.85rem;
  font-weight: 500;
}
</style>
