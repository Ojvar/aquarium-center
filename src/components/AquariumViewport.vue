<template>
  <div class="aquarium-viewport" :class="{ 'is-drop-target': dropActive }" @dragover.prevent="onDragOver" @dragleave="dropActive = false" @drop.prevent="onDrop">
    <div ref="container" class="canvas-host" />
    <div v-if="error" class="absolute-center text-center q-pa-lg">
      <q-icon name="error_outline" size="48px" color="negative" />
      <div class="text-subtitle1 q-mt-sm">{{ t('errors.webgl') }}</div>
      <div class="text-caption text-muted">{{ t('errors.webglHint') }}</div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { useAquariumScene } from '@/composables/useAquariumScene';
import { useDesignStore } from '@/stores/design';
import { DRAG_MIME } from '@/utils/dnd';

const { t } = useI18n();
const container = ref<HTMLElement | null>(null);
const dropActive = ref(false);
const design = useDesignStore();
const { error, manager } = useAquariumScene(container);

function onDragOver(e: DragEvent): void {
  if (e.dataTransfer?.types.includes(DRAG_MIME)) {
    e.dataTransfer.dropEffect = 'copy';
    dropActive.value = true;
  }
}

function onDrop(e: DragEvent): void {
  dropActive.value = false;
  const catalogId = e.dataTransfer?.getData(DRAG_MIME);
  if (!catalogId) return;
  const point = manager.value?.pickFloorPoint(e.clientX, e.clientY) ?? undefined;
  design.addItem(catalogId, point);
}
</script>

<style scoped>
.aquarium-viewport {
  position: absolute;
  inset: 0;
  background: radial-gradient(ellipse at 50% 30%, #12304a 0%, #07111c 70%);
}
.canvas-host {
  position: absolute;
  inset: 0;
}
.canvas-host :deep(canvas) {
  display: block;
  outline: none;
}
.is-drop-target::after {
  content: '';
  position: absolute;
  inset: 8px;
  border: 2px dashed rgba(99, 230, 190, 0.7);
  border-radius: 16px;
  pointer-events: none;
}
</style>
