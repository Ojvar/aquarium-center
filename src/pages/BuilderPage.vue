<template>
  <q-page class="builder-page" :style-fn="pageStyle">
    <AquariumViewport class="fit" />

    <div class="toolbar-overlay" :class="$q.screen.lt.md ? 'toolbar-bottom' : 'toolbar-top'">
      <TransformToolbar />
    </div>

    <transition name="fade">
      <div v-if="design.overlapIds.length" class="overlap-chip" role="status" data-test="overlap-warning">
        <q-icon name="warning" /> {{ t('builder.overlaps', { n: formatNumber(design.overlapIds.length) }) }}
      </div>
    </transition>

    <div class="stats glass-panel gt-xs">
      <div><span class="text-muted">{{ t('builder.stats.volume') }}</span> {{ formatNumber(design.litres) }} L</div>
      <div><span class="text-muted">{{ t('builder.stats.items') }}</span> {{ formatNumber(design.items.length) }}</div>
      <div class="price-tag text-primary">{{ formatPrice(design.total) }}</div>
      <div class="text-muted gt-sm">{{ t('builder.stats.setup', { amount: formatPrice(design.setupCost) }) }}</div>
    </div>

    <transition name="fade">
      <div v-if="design.items.length === 0" class="empty-hint glass-panel">
        <q-icon name="touch_app" size="28px" color="primary" />
        <div class="text-subtitle2 q-mt-xs">{{ t('builder.empty.title') }}</div>
        <div class="text-caption text-muted">{{ t('builder.empty.text') }}</div>
        <div class="row q-gutter-sm justify-center q-mt-sm">
          <q-btn v-for="th in THEMES" :key="th.id" dense outline rounded no-caps size="sm" color="primary" :icon="th.icon" :label="t('themes.' + th.id + '.name')" @click="design.applyTheme(th.id)" />
          <q-btn dense unelevated rounded no-caps size="sm" color="secondary" icon="casino" :label="t('builder.themes.random')" @click="design.randomize()" />
        </div>
      </div>
    </transition>
  </q-page>
</template>

<script setup lang="ts">
import { useQuasar } from 'quasar';
import { useI18n } from 'vue-i18n';
import type { CSSProperties } from 'vue';
import AquariumViewport from '@/components/AquariumViewport.vue';
import TransformToolbar from '@/components/TransformToolbar.vue';
import { useDesignStore } from '@/stores/design';
import { THEMES } from '@/data/themes';
import { formatNumber, formatPrice } from '@/utils/format';

const $q = useQuasar();
const { t } = useI18n();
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
  left: 0;
  right: 0;
  display: flex;
  justify-content: center;
  pointer-events: none;
  z-index: 2;
}
.toolbar-overlay > * {
  pointer-events: auto;
}
.toolbar-top {
  top: 14px;
}
.toolbar-bottom {
  bottom: 12px;
}
.overlap-chip {
  position: absolute;
  top: 64px;
  left: 0;
  right: 0;
  margin: 0 auto;
  width: fit-content;
  padding: 6px 14px;
  border-radius: 999px;
  background: rgba(250, 82, 82, 0.92);
  color: #fff;
  font-size: 0.85rem;
  z-index: 2;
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
  inset: 0;
  margin: auto;
  height: fit-content;
  text-align: center;
  padding: 18px 22px;
  max-width: min(420px, 88vw);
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
