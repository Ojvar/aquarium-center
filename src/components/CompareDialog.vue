<template>
  <q-dialog v-model="ui.compareDialog" @show="capture">
    <q-card class="compare-card" dark>
      <q-card-section class="row items-center q-pb-sm">
        <div class="text-h6">{{ t('builder.compare.title') }}</div>
        <q-space />
        <q-btn v-close-popup flat round dense icon="close" :aria-label="t('common.close')" />
      </q-card-section>
      <q-card-section class="q-pt-none">
        <div v-if="ui.beforeImage && after" class="compare" :style="{ '--pos': pos + '%' }" dir="ltr">
          <img :src="after" alt="" class="layer" />
          <div class="before-clip"><img :src="ui.beforeImage" alt="" class="layer" /></div>
          <div class="handle"><q-icon name="drag_handle" class="rotate-90" /></div>
          <span class="tag tag-before">{{ t('builder.compare.before') }}</span>
          <span class="tag tag-after">{{ t('builder.compare.after') }}</span>
        </div>
        <q-slider v-model="pos" :min="0" :max="100" color="primary" class="q-mt-sm" :aria-label="t('builder.compare.title')" />
      </q-card-section>
      <q-card-actions align="right">
        <q-btn flat no-caps color="grey-4" icon="undo" :label="t('builder.compare.revert')" :disable="!design.canUndo" @click="revert" />
        <q-btn v-close-popup unelevated no-caps color="primary" text-color="dark" :label="t('builder.compare.keep')" />
      </q-card-actions>
    </q-card>
  </q-dialog>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { useUiStore } from '@/stores/ui';
import { useDesignStore } from '@/stores/design';
import { useSceneBridge } from '@/composables/useSceneBridge';

const { t } = useI18n();
const ui = useUiStore();
const design = useDesignStore();
const { captureThumbnail } = useSceneBridge();
const after = ref<string | null>(null);
const pos = ref(50);

function capture(): void {
  after.value = captureThumbnail() ?? null;
  pos.value = 50;
}

function revert(): void {
  design.undo();
  ui.compareDialog = false;
}
</script>

<style scoped>
.compare-card {
  width: 760px;
  max-width: 96vw;
  background: #0b1724;
}
.compare {
  position: relative;
  aspect-ratio: 360 / 220;
  border-radius: 12px;
  overflow: hidden;
  user-select: none;
}
.layer {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.before-clip {
  position: absolute;
  inset: 0;
  clip-path: inset(0 calc(100% - var(--pos)) 0 0);
}
.handle {
  position: absolute;
  top: 0;
  bottom: 0;
  left: var(--pos);
  width: 3px;
  margin-left: -1px;
  background: #3ddbd9;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #0b2545;
}
.handle .q-icon {
  background: #3ddbd9;
  border-radius: 50%;
  padding: 4px;
}
.tag {
  position: absolute;
  top: 10px;
  padding: 2px 10px;
  border-radius: 999px;
  background: rgba(0, 0, 0, 0.55);
  font-size: 0.78rem;
}
.tag-before {
  left: 10px;
}
.tag-after {
  right: 10px;
}
</style>
