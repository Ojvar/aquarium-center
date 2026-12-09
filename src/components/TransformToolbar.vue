<template>
  <div class="transform-toolbar glass-panel row items-center no-wrap q-pa-xs">
    <q-btn-toggle
      v-model="design.transformMode"
      unelevated
      dense
      rounded
      toggle-color="primary"
      toggle-text-color="dark"
      color="transparent"
      text-color="grey-4"
      :options="modes"
    >
      <template v-for="m in modes" :key="m.slot" #[m.slot]>
        <q-tooltip>{{ m.tip }}</q-tooltip>
      </template>
    </q-btn-toggle>

    <q-separator vertical inset class="q-mx-xs" />

    <q-btn
      flat
      round
      dense
      :icon="design.snap ? 'grid_on' : 'grid_off'"
      :color="design.snap ? 'primary' : 'grey-4'"
      aria-label="Toggle snapping"
      @click="design.snap = !design.snap"
    >
      <q-tooltip>Snap to grid (G)</q-tooltip>
    </q-btn>
    <q-btn
      flat
      round
      dense
      :icon="design.animate ? 'pause_circle' : 'play_circle'"
      color="grey-4"
      aria-label="Toggle animation"
      @click="design.animate = !design.animate"
    >
      <q-tooltip>{{ design.animate ? 'Pause' : 'Play' }} animation</q-tooltip>
    </q-btn>
    <q-btn
      flat
      round
      dense
      icon="center_focus_strong"
      color="grey-4"
      aria-label="Reset camera"
      @click="frameTank"
    >
      <q-tooltip>Reset camera</q-tooltip>
    </q-btn>

    <template v-if="design.selectedItem">
      <q-separator vertical inset class="q-mx-xs" />
      <q-btn
        flat
        round
        dense
        icon="content_copy"
        color="grey-4"
        aria-label="Duplicate"
        @click="design.duplicateItem(design.selectedItem.id)"
      >
        <q-tooltip>Duplicate (D)</q-tooltip>
      </q-btn>
      <q-btn
        flat
        round
        dense
        icon="delete"
        color="negative"
        aria-label="Remove"
        @click="design.removeSelected()"
      >
        <q-tooltip>Remove (Del)</q-tooltip>
      </q-btn>
      <q-btn
        flat
        round
        dense
        icon="close"
        color="grey-5"
        aria-label="Deselect"
        @click="design.select(null)"
      >
        <q-tooltip>Deselect (Esc)</q-tooltip>
      </q-btn>
    </template>
  </div>
</template>

<script setup lang="ts">
import { useDesignStore } from '@/stores/design';
import { useSceneBridge } from '@/composables/useSceneBridge';
import type { TransformMode } from '@/types';

const design = useDesignStore();
const { frameTank } = useSceneBridge();

const modes: Array<{ value: TransformMode; icon: string; slot: string; tip: string }> = [
  { value: 'translate', icon: 'open_with', slot: 'move', tip: 'Move (W)' },
  { value: 'rotate', icon: '3d_rotation', slot: 'rotate', tip: 'Rotate (E)' },
  { value: 'scale', icon: 'open_in_full', slot: 'scale', tip: 'Resize (R)' },
];
</script>

<style scoped>
.transform-toolbar {
  border-radius: 999px;
  box-shadow: 0 8px 30px rgba(0, 0, 0, 0.35);
}
.transform-toolbar :deep(.q-btn) {
  min-width: 38px;
  min-height: 38px;
}
</style>
