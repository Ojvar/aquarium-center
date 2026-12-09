<template>
  <div class="tank-settings">
    <!-- Size -->
    <div class="section-title q-mb-sm">{{ t('builder.tank.size') }}</div>
    <div class="row q-gutter-xs q-mb-sm">
      <q-chip
        v-for="p in catalog.tankPresets"
        :key="p.id"
        clickable
        dense
        :outline="design.tank.presetId !== p.id"
        :color="design.tank.presetId === p.id ? 'primary' : undefined"
        :text-color="design.tank.presetId === p.id ? 'dark' : undefined"
        @click="design.applyTankPreset(p.id)"
      >
        {{ t('presets.tank.' + p.id) }}
      </q-chip>
    </div>
    <div v-for="d in dims" :key="d.key" class="row items-center no-wrap q-gutter-x-sm">
      <span class="dim-label">{{ t(d.label) }}</span>
      <q-slider
        class="col"
        :model-value="design.tank[d.key]"
        :min="d.min"
        :max="d.max"
        :step="5"
        color="primary"
        @update:model-value="(v) => v !== null && design.setTankDimension(d.key, v)"
      />
      <span class="value">{{ formatNumber(design.tank[d.key]) }} cm</span>
    </div>
    <div class="row justify-between text-caption text-muted q-mt-xs">
      <span>{{ t('builder.tank.litres', { n: formatNumber(design.litres) }) }}</span>
      <span>{{ t('builder.tank.cost', { amount: formatPrice(tankCost) }) }}</span>
    </div>

    <!-- Style -->
    <div class="section-title q-mt-lg q-mb-sm">{{ t('builder.tank.style') }}</div>
    <div class="styles">
      <button
        v-for="st in TANK_STYLES"
        :key="st.id"
        type="button"
        class="style-card"
        :class="{ active: design.tank.style === st.id }"
        :data-test="'style-' + st.id"
        @click="design.setTank({ style: st.id })"
      >
        <span class="style-preview" :style="{ background: st.cabinet, borderTopColor: st.trim ?? '#dfe7ee' }" />
        <span class="text-caption">{{ t('tankStyles.' + st.id) }}</span>
      </button>
    </div>

    <!-- Substrate -->
    <div class="section-title q-mt-lg q-mb-sm">{{ t('builder.tank.substrate') }}</div>
    <div class="row q-gutter-sm">
      <button
        v-for="s in SUBSTRATES"
        :key="s.id"
        type="button"
        class="substrate"
        :class="{ active: design.tank.substrate === s.id }"
        :aria-label="t('substrates.' + s.id)"
        @click="design.setTank({ substrate: s.id })"
      >
        <span class="dot" :style="{ background: s.color }" />
        <span class="text-caption">{{ t('substrates.' + s.id) }}</span>
      </button>
    </div>
    <div
      v-if="design.tank.substrate !== 'none'"
      class="row items-center no-wrap q-gutter-x-sm q-mt-sm"
    >
      <span class="dim-label">{{ t('builder.tank.depth') }}</span>
      <q-slider
        class="col"
        :model-value="design.tank.substrateDepth"
        :min="1"
        :max="12"
        :step="1"
        color="primary"
        @update:model-value="(v) => v !== null && design.setTank({ substrateDepth: v })"
      />
      <span class="value">{{ formatNumber(design.tank.substrateDepth) }} cm</span>
    </div>

    <!-- Background -->
    <div class="section-title q-mt-lg q-mb-sm">{{ t('builder.tank.background') }}</div>
    <div class="row q-gutter-sm items-center">
      <button
        v-for="b in BACKGROUND_PRESETS"
        :key="b.id"
        type="button"
        class="bg-swatch"
        :class="{ active: design.background.presetId === b.id }"
        :style="bgStyle(b)"
        :aria-label="t('presets.background.' + b.id)"
        @click="design.applyBackgroundPreset(b.id)"
      >
        <q-icon v-if="!b.enabled" name="block" size="16px" color="grey-7" />
        <q-tooltip>{{ t('presets.background.' + b.id) }}</q-tooltip>
      </button>
    </div>
    <div class="row items-center q-gutter-sm q-mt-sm">
      <span class="text-caption text-muted">{{ t('builder.tank.custom') }}</span>
      <ColorSwatch
        :model-value="design.background.topColor"
        :label="t('builder.tank.topColor')"
        @update:model-value="(c) => design.setBackground({ topColor: c })"
      />
      <ColorSwatch
        :model-value="design.background.bottomColor"
        :label="t('builder.tank.bottomColor')"
        @update:model-value="(c) => design.setBackground({ bottomColor: c })"
      />
    </div>

    <!-- Lighting -->
    <div class="section-title q-mt-lg q-mb-sm">{{ t('builder.tank.lighting') }}</div>
    <div class="row q-gutter-xs">
      <q-btn
        v-for="l in LIGHTING_PRESETS"
        :key="l.id"
        dense
        no-caps
        rounded
        size="sm"
        :unelevated="design.lighting.presetId === l.id"
        :outline="design.lighting.presetId !== l.id"
        :color="design.lighting.presetId === l.id ? 'primary' : 'grey-5'"
        :text-color="design.lighting.presetId === l.id ? 'dark' : undefined"
        :icon="l.icon"
        :label="t('presets.lighting.' + l.id)"
        class="q-px-sm"
        @click="design.applyLightingPreset(l.id)"
      />
    </div>
    <div class="row items-center no-wrap q-gutter-x-sm q-mt-sm">
      <span class="dim-label">{{ t('builder.tank.light') }}</span>
      <q-slider
        class="col"
        :model-value="design.lighting.intensity"
        :min="0"
        :max="3.5"
        :step="0.1"
        color="primary"
        @update:model-value="(v) => v !== null && design.setLighting({ intensity: v })"
      />
      <ColorSwatch
        :model-value="design.lighting.color"
        :label="t('builder.tank.lightColor')"
        @update:model-value="(c) => design.setLighting({ color: c })"
      />
    </div>
    <div class="row items-center no-wrap q-gutter-x-sm">
      <span class="dim-label">{{ t('builder.tank.ambient') }}</span>
      <q-slider
        class="col"
        :model-value="design.lighting.ambient"
        :min="0"
        :max="2"
        :step="0.05"
        color="primary"
        @update:model-value="(v) => v !== null && design.setLighting({ ambient: v })"
      />
    </div>

    <!-- Water -->
    <div class="section-title q-mt-lg q-mb-sm">{{ t('builder.tank.water') }}</div>
    <div class="row q-gutter-xs">
      <q-btn
        v-for="w in WATER_PRESETS"
        :key="w.id"
        dense
        no-caps
        rounded
        size="sm"
        :unelevated="design.lighting.waterPresetId === w.id"
        :outline="design.lighting.waterPresetId !== w.id"
        :color="design.lighting.waterPresetId === w.id ? 'primary' : 'grey-5'"
        :text-color="design.lighting.waterPresetId === w.id ? 'dark' : undefined"
        :icon="w.icon"
        :label="t('presets.water.' + w.id)"
        class="q-px-sm"
        :data-test="'water-' + w.id"
        @click="design.applyWaterPreset(w.id)"
      />
    </div>
    <div class="row items-center no-wrap q-gutter-x-sm q-mt-sm">
      <span class="dim-label">{{ t('builder.tank.clarity') }}</span>
      <q-slider
        class="col"
        :model-value="design.lighting.waterOpacity"
        :min="0.03"
        :max="0.4"
        :step="0.01"
        color="primary"
        @update:model-value="(v) => v !== null && design.setLighting({ waterOpacity: v })"
      />
      <ColorSwatch
        :model-value="design.lighting.waterColor"
        :label="t('builder.tank.waterTint')"
        @update:model-value="(c) => design.setLighting({ waterColor: c })"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import type { TankConfig } from '@/types';
import type { BackgroundPreset } from '@/data/presets';
import ColorSwatch from './ColorSwatch.vue';
import { useDesignStore } from '@/stores/design';
import { useCatalogStore } from '@/stores/catalog';
import { BACKGROUND_PRESETS, LIGHTING_PRESETS, SUBSTRATES, TANK_STYLES, WATER_PRESETS } from '@/data/presets';
import { tankPrice } from '@/utils/tank';
import { formatNumber, formatPrice } from '@/utils/format';

const { t } = useI18n();
const design = useDesignStore();
const catalog = useCatalogStore();

const dims: Array<{
  key: keyof Pick<TankConfig, 'width' | 'height' | 'depth'>;
  label: string;
  min: number;
  max: number;
}> = [
  { key: 'width', label: 'builder.tank.width', min: 30, max: 200 },
  { key: 'height', label: 'builder.tank.height', min: 25, max: 80 },
  { key: 'depth', label: 'builder.tank.depthDim', min: 25, max: 80 },
];

const tankCost = computed(() => tankPrice(design.tank));

function bgStyle(b: BackgroundPreset): Record<string, string> {
  return b.enabled
    ? { background: `linear-gradient(180deg, ${b.topColor}, ${b.bottomColor})` }
    : { background: 'repeating-linear-gradient(45deg, #1c2a38 0 4px, #24384a 4px 8px)' };
}
</script>

<style scoped>
.dim-label {
  width: 56px;
  font-size: 0.78rem;
  color: #8fb3c9;
}
.value {
  width: 56px;
  text-align: right;
  font-size: 0.8rem;
  font-variant-numeric: tabular-nums;
}
.substrate {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 4px 10px 4px 4px;
  border-radius: 999px;
  border: 1px solid rgba(144, 224, 239, 0.18);
  background: transparent;
  color: inherit;
  cursor: pointer;
}
.substrate.active {
  border-color: #22b8cf;
  background: rgba(34, 184, 207, 0.12);
}
.substrate .dot {
  width: 20px;
  height: 20px;
  border-radius: 50%;
  border: 1px solid rgba(255, 255, 255, 0.25);
}
.styles {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 6px;
}
.style-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  padding: 6px 2px;
  border-radius: 10px;
  border: 1px solid rgba(144, 224, 239, 0.18);
  background: transparent;
  color: inherit;
  cursor: pointer;
}
.style-card.active {
  border-color: #22b8cf;
  background: rgba(34, 184, 207, 0.12);
}
.style-preview {
  width: 34px;
  height: 22px;
  border-radius: 3px;
  border-top: 4px solid;
}
.bg-swatch {
  width: 36px;
  height: 36px;
  border-radius: 10px;
  border: 2px solid rgba(255, 255, 255, 0.15);
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
}
.bg-swatch.active {
  border-color: #63e6be;
  box-shadow: 0 0 0 2px rgba(99, 230, 190, 0.25);
}
</style>
