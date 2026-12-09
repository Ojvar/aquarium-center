<template>
  <q-page class="aq-page">
    <div class="row items-end q-mb-lg q-col-gutter-md">
      <div class="col-12 col-md">
        <h1 class="aq-page-title">{{ heading }}</h1>
        <div class="aq-subtitle">{{ t('shop.subtitle') }}</div>
      </div>
      <div class="col-12 col-md-auto row no-wrap q-gutter-sm items-center">
        <q-input v-model="text" dense outlined rounded clearable class="search" :placeholder="t('shop.searchPlaceholder')" maxlength="60" debounce="200" data-test="shop-search">
          <template #prepend><q-icon name="search" /></template>
        </q-input>
        <q-select v-model="sort" dense outlined rounded emit-value map-options class="sort" :options="sortOptions" :label="t('shop.sort')" data-test="shop-sort" />
        <q-btn v-if="$q.screen.lt.md" round outline color="primary" icon="tune" :aria-label="t('shop.filters')" @click="filterDialog = true" />
      </div>
    </div>

    <div class="row q-col-gutter-lg">
      <aside v-if="$q.screen.gt.sm" class="col-3">
        <div class="aq-card q-pa-md sticky">
          <ShopFilters v-model="filters" @reset="reset" />
        </div>
      </aside>
      <div class="col">
        <div class="text-muted q-mb-sm" data-test="result-count">{{ t('shop.results', { n: formatNumber(results.length) }) }}</div>
        <StateView
          :loading="!catalog.loaded && !catalog.error"
          :error="catalog.error"
          :retry="() => catalog.load(true)"
          :empty="results.length === 0"
          empty-icon="search_off"
          :empty-title="t('shop.noResults')"
          :empty-text="t('shop.noResultsHint')"
        >
          <div class="product-grid">
            <ProductCard v-for="p in results" :key="p.id" :product="p" />
          </div>
          <template #empty-action>
            <q-btn outline rounded no-caps color="primary" :label="t('shop.reset')" @click="reset" />
          </template>
        </StateView>
      </div>
    </div>

    <q-dialog v-model="filterDialog" position="bottom">
      <q-card class="full-width filter-sheet">
        <q-card-section class="row items-center">
          <div class="text-h6">{{ t('shop.filters') }}</div>
          <q-space />
          <q-btn v-close-popup flat round icon="close" :aria-label="t('common.close')" />
        </q-card-section>
        <q-card-section class="q-pt-none scroll" style="max-height: 70vh">
          <ShopFilters v-model="filters" @reset="reset" />
        </q-card-section>
        <q-card-actions>
          <q-btn v-close-popup unelevated rounded no-caps color="primary" class="full-width" :label="t('shop.showResults', { n: results.length })" />
        </q-card-actions>
      </q-card>
    </q-dialog>
  </q-page>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import { useQuasar } from 'quasar';
import { useI18n } from 'vue-i18n';
import { useRoute, useRouter } from 'vue-router';
import type { ItemCategory } from '@/types';
import { CATEGORIES } from '@/data/catalog';
import ProductCard from '@/components/shop/ProductCard.vue';
import ShopFilters, { type ShopFilterModel } from '@/components/shop/ShopFilters.vue';
import StateView from '@/components/common/StateView.vue';
import { useCatalogStore, type SortKey } from '@/stores/catalog';
import { formatNumber } from '@/utils/format';

const $q = useQuasar();
const { t } = useI18n();
const route = useRoute();
const router = useRouter();
const catalog = useCatalogStore();

function isCategory(v: unknown): v is ItemCategory {
  return typeof v === 'string' && CATEGORIES.some((c) => c.id === v);
}

const blank = (): ShopFilterModel => ({ category: 'all', water: 'all', minPrice: null, maxPrice: null, inStockOnly: false, onSale: false, tag: null });
const filters = ref<ShopFilterModel>({ ...blank(), category: isCategory(route.query.cat) ? route.query.cat : 'all' });
const text = ref(typeof route.query.q === 'string' ? route.query.q : '');
const sort = ref<SortKey>('popular');
const filterDialog = ref(false);

const sortOptions = computed(() =>
  (['popular', 'newest', 'priceAsc', 'priceDesc', 'name'] as const).map((k) => ({ value: k, label: t('shop.sortBy.' + k) })),
);

const results = computed(() =>
  catalog.query({
    ...filters.value,
    minPrice: typeof filters.value.minPrice === 'number' ? filters.value.minPrice : null,
    maxPrice: typeof filters.value.maxPrice === 'number' ? filters.value.maxPrice : null,
    text: text.value ?? '',
    sort: sort.value,
  }),
);

const heading = computed(() => (filters.value.category === 'all' ? t('shop.title') : t('categories.' + filters.value.category)));

function reset(): void {
  filters.value = blank();
  text.value = '';
}

watch(
  () => route.query,
  (q) => {
    if (typeof q.q === 'string') text.value = q.q;
    if (isCategory(q.cat)) filters.value.category = q.cat;
  },
);
watch(
  () => [filters.value.category, text.value] as const,
  ([cat, q]) => {
    void router.replace({ query: { ...(cat !== 'all' ? { cat } : {}), ...(q ? { q } : {}) } });
  },
);

onMounted(() => void catalog.ensureThumbnails());
</script>

<style scoped>
.search {
  min-width: 0;
  flex: 1 1 200px;
}
.sort {
  flex: 0 1 170px;
  min-width: 120px;
}
.sticky {
  position: sticky;
  top: 84px;
}
.product-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(210px, 1fr));
  gap: 16px;
}
@media (max-width: 599px) {
  .product-grid {
    grid-template-columns: repeat(2, 1fr);
    gap: 10px;
  }
  .sort {
    min-width: 130px;
  }
}
.filter-sheet {
  border-radius: 20px 20px 0 0 !important;
}
</style>
