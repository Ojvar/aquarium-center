<template>
  <q-page class="builder-page" :style-fn="pageStyle">
    <AquariumViewport class="fit" />

    <TransformToolbar
      class="toolbar-overlay"
      :class="$q.screen.lt.md ? 'toolbar-bottom' : 'toolbar-top'"
    />

    <div class="stats glass-panel gt-xs">
      <div><span class="text-muted">Volume</span> {{ design.litres }} L</div>
      <div><span class="text-muted">Items</span> {{ design.items.length }}</div>
      <div class="price-tag text-primary">{{ formatPrice(design.total) }}</div>
    </div>

    <transition name="fade">
      <div v-if="design.items.length === 0" class="empty-hint glass-panel">
        <q-icon name="touch_app" size="28px" color="primary" />
        <div class="text-subtitle2 q-mt-xs">Your tank is empty</div>
        <div class="text-caption text-muted">
          Add rocks, plants, corals, fish &amp; equipment from the library — or start from a
          template.
        </div>
        <div class="row q-gutter-sm justify-center q-mt-sm">
          <q-btn
            v-for="t in LAYOUT_TEMPLATES"
            :key="t.id"
            dense
            outline
            rounded
            no-caps
            size="sm"
            color="primary"
            :icon="t.icon"
            :label="t.name"
            @click="design.applyTemplate(t.id)"
          />
        </div>
      </div>
    </transition>
  </q-page>
</template>

<script setup lang="ts">
import { useQuasar } from 'quasar';
import type { CSSProperties } from 'vue';
import AquariumViewport from '@/components/AquariumViewport.vue';
import TransformToolbar from '@/components/TransformToolbar.vue';
import { useDesignStore } from '@/stores/design';
import { LAYOUT_TEMPLATES } from '@/data/templates';
import { formatPrice } from '@/utils/format';

const $q = useQuasar();
const design = useDesignStore();

function pageStyle(offset: number, height: number): CSSProperties {
  return { height: `${height - offset}px` };
}
</script>

<style scoped>
.builder-page {
  position: relative;
  overflow: hidden;
}
.toolbar-overlay {
  position: absolute;
  left: 50%;
  transform: translateX(-50%);
  z-index: 2;
}
.toolbar-top {
  top: 14px;
}
.toolbar-bottom {
  bottom: 12px;
}
.stats {
  position: absolute;
  left: 14px;
  bottom: 14px;
  display: flex;
  gap: 14px;
  padding: 8px 14px;
  font-size: 0.82rem;
  z-index: 2;
}
.empty-hint {
  position: absolute;
  left: 50%;
  top: 50%;
  transform: translate(-50%, -50%);
  text-align: center;
  padding: 18px 22px;
  max-width: min(380px, 88vw);
  z-index: 2;
}
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.25s;
}
.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>
