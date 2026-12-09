<template>
  <div class="library column no-wrap fit">
    <div class="q-pa-md q-pb-sm">
      <div class="section-title q-mb-sm">{{ t('builder.library.title') }}</div>
      <q-input v-model="query" dense outlined rounded clearable :placeholder="t('builder.library.search')" debounce="150" maxlength="60" data-test="library-search">
        <template #prepend><q-icon name="search" /></template>
      </q-input>
    </div>
    <div class="chips q-px-md q-pb-sm">
      <q-chip
        v-for="c in filters"
        :key="c.id"
        clickable
        dense
        :icon="c.icon"
        :outline="filter !== c.id"
        :color="filter === c.id ? 'primary' : undefined"
        :text-color="filter === c.id ? 'dark' : undefined"
        @click="filter = c.id"
      >
        {{ c.label }}
        <q-badge v-if="c.count !== null" rounded color="transparent" :text-color="filter === c.id ? 'dark' : 'grey-5'">{{ formatNumber(c.count) }}</q-badge>
      </q-chip>
    </div>
    <q-scroll-area class="col">
      <div class="q-px-md q-pb-md">
        <template v-if="showTanks">
          <div class="section-title q-my-sm">{{ t('builder.library.tanks') }}</div>
          <div class="column q-gutter-sm q-mb-md">
            <q-card
              v-for="p in catalog.tankPresets"
              :key="p.id"
              flat
              class="tank-card cursor-pointer"
              :class="{ active: design.tank.presetId === p.id }"
              :data-test="'tank-' + p.id"
              @click="pickTank(p.id)"
            >
              <q-card-section class="row items-center no-wrap q-pa-sm">
                <div class="tank-icon" :style="tankIconStyle(p)" />
                <div class="col q-ml-sm">
                  <div class="text-weight-medium">{{ t('presets.tank.' + p.id) }}</div>
                  <div class="text-caption text-muted">{{ formatNumber(p.width) }}×{{ formatNumber(p.height) }}×{{ formatNumber(p.depth) }} cm · {{ t('presets.tankDesc.' + p.id) }}</div>
                </div>
                <div class="price-tag text-primary q-ml-sm">{{ formatPrice(priceOf(p)) }}</div>
              </q-card-section>
            </q-card>
          </div>
        </template>

        <template v-if="filter !== 'tanks'">
          <div v-if="filter === 'all'" class="section-title q-my-sm">{{ t('builder.library.items') }}</div>
          <div v-if="results.length" class="grid">
            <ItemCard v-for="item in results" :key="item.id" :item="item" :thumbnail="catalog.renderedImageOf(item)" @add="add" />
          </div>
          <div v-else class="text-center text-muted q-pa-lg">
            <q-icon name="search_off" size="32px" />
            <div>{{ t('builder.library.noMatch', { q: query ?? '' }) }}</div>
          </div>
        </template>

        <div class="text-caption text-muted q-mt-md gt-sm">{{ t('builder.library.tip') }}</div>
      </div>
    </q-scroll-area>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { useQuasar } from 'quasar';
import { useI18n } from 'vue-i18n';
import type { ItemCategory, TankPreset } from '@/types';
import ItemCard from './ItemCard.vue';
import { useCatalogStore } from '@/stores/catalog';
import { useDesignStore } from '@/stores/design';
import { CATEGORIES } from '@/data/catalog';
import { formatNumber, formatPrice } from '@/utils/format';
import { tankPrice } from '@/utils/tank';

type LibraryFilter = 'all' | 'tanks' | ItemCategory;

const emit = defineEmits<{ added: [catalogId: string] }>();
const $q = useQuasar();
const { t } = useI18n();
const catalog = useCatalogStore();
const design = useDesignStore();
const query = ref<string | null>('');
const filter = ref<LibraryFilter>('all');

const filters = computed(() => [
  { id: 'all' as const, label: t('common.all'), icon: 'apps', count: catalog.buildable.length },
  { id: 'tanks' as const, label: t('builder.library.tanksShort'), icon: 'crop_square', count: catalog.tankPresets.length },
  ...CATEGORIES.filter((c) => c.builder).map((c) => ({ id: c.id, icon: c.icon, label: t('categories.' + c.id), count: catalog.countsByCategory[c.id] })),
]);

const showTanks = computed(() => (filter.value === 'all' && !query.value) || filter.value === 'tanks');
const results = computed(() => (filter.value === 'tanks' ? [] : catalog.search(query.value ?? '', filter.value)));

function priceOf(p: TankPreset): number {
  return tankPrice({ ...design.tank, width: p.width, height: p.height, depth: p.depth });
}

function tankIconStyle(p: TankPreset): Record<string, string> {
  const max = 150;
  return { width: `${18 + (p.width / max) * 30}px`, height: `${14 + (p.height / max) * 30}px` };
}

function pickTank(id: string): void {
  design.applyTankPreset(id);
  $q.notify({ message: t('builder.library.tankUpdated'), icon: 'crop_square', color: 'secondary', timeout: 1200 });
}

function add(catalogId: string): void {
  const item = design.addItem(catalogId);
  if (item) emit('added', catalogId);
}
</script>

<style scoped>
.chips {
  display: flex;
  flex-wrap: wrap;
  gap: 2px;
}
.grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}
.tank-card {
  background: rgba(255, 255, 255, 0.035);
  border: 1px solid rgba(144, 224, 239, 0.1);
  border-radius: 12px;
}
.tank-card.active {
  border-color: rgba(99, 230, 190, 0.6);
  background: rgba(99, 230, 190, 0.08);
}
.tank-icon {
  border: 2px solid #74c0fc;
  border-top-width: 3px;
  border-top-color: #212529;
  border-radius: 3px;
  background: linear-gradient(180deg, rgba(116, 192, 252, 0.15), rgba(116, 192, 252, 0.45));
  flex-shrink: 0;
}
</style>
