<template>
  <div class="transform-toolbar glass-panel row items-center no-wrap q-pa-xs">
    <q-btn flat round dense icon="undo" color="grey-4" :disable="!design.canUndo" :aria-label="t('builder.undo')" data-test="undo" @click="design.undo()">
      <q-tooltip>{{ t('builder.undo') }} (Ctrl+Z)</q-tooltip>
    </q-btn>
    <q-btn flat round dense icon="redo" color="grey-4" :disable="!design.canRedo" :aria-label="t('builder.redo')" data-test="redo" @click="design.redo()">
      <q-tooltip>{{ t('builder.redo') }} (Ctrl+Y)</q-tooltip>
    </q-btn>
    <q-separator vertical inset class="q-mx-xs" />
    <q-btn-toggle v-model="design.transformMode" unelevated dense rounded toggle-color="primary" toggle-text-color="dark" color="transparent" text-color="grey-4" :options="modes">
      <template v-for="m in modes" :key="m.slot" #[m.slot]>
        <q-tooltip>{{ t(m.tip) }} ({{ m.key }})</q-tooltip>
      </template>
    </q-btn-toggle>
    <q-separator vertical inset class="q-mx-xs" />
    <q-btn flat round dense :icon="design.snap ? 'grid_on' : 'grid_off'" :color="design.snap ? 'primary' : 'grey-4'" :aria-label="t('builder.snap')" @click="design.snap = !design.snap">
      <q-tooltip>{{ t('builder.snap') }} (G)</q-tooltip>
    </q-btn>
    <q-btn v-if="$q.screen.gt.xs" flat round dense :icon="design.animate ? 'pause_circle' : 'play_circle'" color="grey-4" :aria-label="t('builder.animation')" @click="design.animate = !design.animate">
      <q-tooltip>{{ t('builder.animation') }}</q-tooltip>
    </q-btn>
    <q-btn flat round dense icon="center_focus_strong" color="grey-4" :aria-label="t('builder.resetCamera')" @click="frameTank">
      <q-tooltip>{{ t('builder.resetCamera') }}</q-tooltip>
    </q-btn>
    <template v-if="design.selectedItem">
      <q-separator vertical inset class="q-mx-xs" />
      <q-btn flat round dense icon="content_copy" color="grey-4" :aria-label="t('builder.props.duplicate')" @click="design.duplicateItem(design.selectedItem.id)">
        <q-tooltip>{{ t('builder.props.duplicate') }} (D)</q-tooltip>
      </q-btn>
      <q-btn flat round dense icon="delete" color="negative" :aria-label="t('common.remove')" @click="design.removeSelected()">
        <q-tooltip>{{ t('common.remove') }} (Del)</q-tooltip>
      </q-btn>
    </template>
  </div>
</template>

<script setup lang="ts">
import { useQuasar } from 'quasar';
import { useI18n } from 'vue-i18n';
import type { TransformMode } from '@/types';
import { useDesignStore } from '@/stores/design';
import { useSceneBridge } from '@/composables/useSceneBridge';

const $q = useQuasar();
const { t } = useI18n();
const design = useDesignStore();
const { frameTank } = useSceneBridge();

const modes: Array<{ value: TransformMode; icon: string; slot: string; tip: string; key: string }> = [
  { value: 'translate', icon: 'open_with', slot: 'move', tip: 'builder.move', key: 'W' },
  { value: 'rotate', icon: '3d_rotation', slot: 'rotate', tip: 'builder.rotate', key: 'E' },
  { value: 'scale', icon: 'open_in_full', slot: 'scale', tip: 'builder.resize', key: 'R' },
].map((m) => ({ ...m, value: m.value as TransformMode }));
</script>

<style scoped>
.transform-toolbar {
  border-radius: 999px;
  box-shadow: 0 8px 30px rgba(0, 0, 0, 0.35);
  max-width: calc(100vw - 16px);
  overflow-x: auto;
}
.transform-toolbar :deep(.q-btn) {
  min-width: 36px;
  min-height: 36px;
}
</style>
