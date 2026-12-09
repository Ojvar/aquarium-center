<template>
  <div class="filters">
    <div class="section-title q-mb-sm">{{ t('shop.categories') }}</div>
    <q-list dense class="q-mb-md">
      <q-item v-for="c in categoryOptions" :key="c.id" clickable :active="model.category === c.id" active-class="cat-active" class="cat-item" :data-test="'cat-' + c.id" @click="model.category = c.id">
        <q-item-section avatar><q-icon :name="c.icon" size="20px" /></q-item-section>
        <q-item-section>{{ c.label }}</q-item-section>
        <q-item-section side class="text-caption">{{ formatNumber(c.count) }}</q-item-section>
      </q-item>
    </q-list>

    <div class="section-title q-mb-sm">{{ t('shop.water') }}</div>
    <q-btn-toggle
      v-model="model.water"
      spread
      no-caps
      unelevated
      rounded
      toggle-color="primary"
      color="grey-2"
      text-color="grey-9"
      class="q-mb-md"
      :options="[
        { value: 'all', label: t('common.all') },
        { value: 'fresh', label: t('water.fresh') },
        { value: 'salt', label: t('water.salt') },
      ]"
    />

    <div class="section-title q-mb-sm">{{ t('shop.price') }}</div>
    <div class="row q-col-gutter-sm q-mb-md">
      <q-input v-model.number="model.minPrice" class="col-6" type="number" dense outlined min="0" :label="t('shop.min')" />
      <q-input v-model.number="model.maxPrice" class="col-6" type="number" dense outlined min="0" :label="t('shop.max')" />
    </div>

    <q-toggle v-model="model.inStockOnly" :label="t('shop.inStockOnly')" class="full-width" />
    <q-toggle v-model="model.onSale" :label="t('shop.onSale')" class="full-width q-mb-md" />

    <div class="section-title q-mb-sm">{{ t('shop.tags') }}</div>
    <div class="row q-gutter-xs">
      <q-chip v-for="tag in tags" :key="tag" clickable dense :outline="model.tag !== tag" :color="model.tag === tag ? 'primary' : 'grey-7'" :text-color="model.tag === tag ? 'white' : undefined" @click="model.tag = model.tag === tag ? null : tag">
        #{{ tag }}
      </q-chip>
    </div>
    <q-btn flat no-caps color="primary" icon="restart_alt" class="q-mt-md" :label="t('shop.reset')" @click="emit('reset')" />
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import type { ItemCategory } from '@/types';
import { CATEGORIES } from '@/data/catalog';
import { useCatalogStore } from '@/stores/catalog';
import { formatNumber } from '@/utils/format';

export interface ShopFilterModel {
  category: ItemCategory | 'all';
  water: 'all' | 'fresh' | 'salt';
  minPrice: number | null;
  maxPrice: number | null;
  inStockOnly: boolean;
  onSale: boolean;
  tag: string | null;
}

const model = defineModel<ShopFilterModel>({ required: true });
const emit = defineEmits<{ reset: [] }>();
const { t } = useI18n();
const catalog = useCatalogStore();

const categoryOptions = computed(() => [
  { id: 'all' as const, icon: 'apps', label: t('common.all'), count: catalog.items.length },
  ...CATEGORIES.map((c) => ({ id: c.id, icon: c.icon, label: t('categories.' + c.id), count: catalog.countsByCategory[c.id] })),
]);
const tags = computed(() => catalog.allTags.slice(0, 24));
</script>

<style scoped>
.cat-item {
  border-radius: 10px;
}
.cat-active {
  background: var(--aq-foam);
  color: var(--aq-turquoise);
  font-weight: 600;
}
</style>
