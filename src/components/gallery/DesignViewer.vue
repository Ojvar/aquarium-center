<template>
  <div class="viewer">
    <div ref="container" class="fit" />
    <div v-if="error" class="absolute-full flex flex-center text-white q-pa-md text-center">{{ t('errors.webgl') }}</div>
  </div>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import type { AquariumDesign } from '@/types';
import type { SceneManager } from '@/three/SceneManager';
import { useCatalogStore } from '@/stores/catalog';

/** Read-only, auto-rotating 3D view of a design. */
const props = defineProps<{ design: AquariumDesign }>();
const { t } = useI18n();
const catalog = useCatalogStore();
const container = ref<HTMLElement | null>(null);
const error = ref(false);
let engine: SceneManager | null = null;

function apply(): void {
  if (!engine) return;
  engine.setEnvironment(props.design.tank, props.design.background, props.design.lighting);
  engine.syncItems(props.design.items, (id) => catalog.get(id));
}

onMounted(async () => {
  if (!container.value) return;
  try {
    const { SceneManager } = await import('@/three/SceneManager');
    engine = new SceneManager(container.value, { onSelect: () => undefined, onItemTransform: () => undefined }, { readOnly: true });
    apply();
  } catch (e) {
    console.warn(e);
    error.value = true;
  }
});

watch(() => props.design, apply, { deep: true });

onBeforeUnmount(() => {
  engine?.dispose();
  engine = null;
});
</script>

<style scoped>
.viewer {
  position: relative;
  background: #081420;
  border-radius: var(--aq-radius);
  overflow: hidden;
  min-height: 320px;
}
</style>
