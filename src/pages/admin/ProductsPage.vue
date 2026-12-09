<template>
  <div>
    <div class="row items-center q-mb-md q-col-gutter-sm">
      <div class="col-12 col-md">
        <h1 class="aq-page-title">{{ t('admin.products.title') }}</h1>
        <div class="aq-subtitle">{{ t('admin.products.subtitle', { n: formatNumber(products.length) }) }}</div>
      </div>
      <div class="col-12 col-md-auto row q-gutter-sm">
        <q-input v-model="filter" dense outlined rounded clearable :placeholder="t('common.search')" maxlength="60" style="min-width: 200px" data-test="admin-product-search">
          <template #prepend><q-icon name="search" /></template>
        </q-input>
        <q-select v-model="category" dense outlined rounded emit-value map-options :options="categoryOptions" style="min-width: 150px" />
        <q-btn unelevated rounded no-caps color="primary" icon="add" :label="t('admin.products.new')" :to="{ name: 'admin-product-new' }" data-test="admin-new-product" />
      </div>
    </div>
    <q-table
      flat
      bordered
      class="aq-table"
      row-key="id"
      :rows="rows"
      :columns="columns"
      :loading="loading"
      :pagination="{ rowsPerPage: 15, sortBy: 'name' }"
      :no-data-label="t('common.empty')"
      :rows-per-page-label="t('common.rowsPerPage')"
    >
      <template #body-cell-image="p">
        <q-td :props="p"><q-avatar rounded size="44px" class="studio"><img v-if="catalog.imageOf(p.row)" :src="catalog.imageOf(p.row)!" alt="" /></q-avatar></q-td>
      </template>
      <template #body-cell-name="p">
        <q-td :props="p">
          <router-link :to="{ name: 'admin-product-edit', params: { id: p.row.id } }" class="text-weight-medium name-link">{{ productName(p.row) }}</router-link>
          <div class="text-caption text-muted">{{ p.row.sku }}</div>
        </q-td>
      </template>
      <template #body-cell-category="p">
        <q-td :props="p">{{ t('categories.' + p.row.category) }}</q-td>
      </template>
      <template #body-cell-price="p">
        <q-td :props="p"><PriceDisplay :price="p.row.price" :discount="p.row.discountPercent" size="sm" /></q-td>
      </template>
      <template #body-cell-stock="p">
        <q-td :props="p">
          <q-badge :color="p.row.stock === 0 ? 'negative' : p.row.stock <= LOW_STOCK_THRESHOLD ? 'orange' : 'grey-3'" :text-color="p.row.stock > LOW_STOCK_THRESHOLD ? 'dark' : 'white'" class="cursor-pointer tabular">
            {{ formatNumber(p.row.stock) }}
            <q-popup-edit #default="scope" :model-value="p.row.stock" buttons :label-set="t('common.save')" :label-cancel="t('common.cancel')" :validate="(v: number) => Number.isInteger(v) && v >= 0 && v <= 100000" @save="(v: number) => setStock(p.row, v)">
              <q-input v-model.number="scope.value" type="number" dense autofocus min="0" :label="t('admin.products.stock')" @keyup.enter="scope.set" />
            </q-popup-edit>
          </q-badge>
        </q-td>
      </template>
      <template #body-cell-enabled="p">
        <q-td :props="p"><q-toggle :model-value="p.row.enabled" color="positive" :aria-label="t('admin.products.enabled')" @update:model-value="(v: boolean) => setEnabled(p.row, v)" /></q-td>
      </template>
      <template #body-cell-actions="p">
        <q-td :props="p" class="text-no-wrap">
          <q-btn flat round dense icon="edit" color="primary" :to="{ name: 'admin-product-edit', params: { id: p.row.id } }" :aria-label="t('common.edit')" />
          <q-btn flat round dense icon="delete_outline" color="negative" :aria-label="t('common.delete')" @click="remove(p.row)" />
        </q-td>
      </template>
    </q-table>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useQuasar, type QTableColumn } from 'quasar';
import { useI18n } from 'vue-i18n';
import type { CatalogItem, ItemCategory } from '@/types';
import PriceDisplay from '@/components/shop/PriceDisplay.vue';
import { CATEGORIES } from '@/data/catalog';
import { LOW_STOCK_THRESHOLD } from '@/domain/inventory';
import { useApi } from '@/services';
import { useCatalogStore } from '@/stores/catalog';
import { useFeedback } from '@/composables/useFeedback';
import { formatNumber, productName } from '@/utils/format';

const $q = useQuasar();
const { t } = useI18n();
const api = useApi();
const catalog = useCatalogStore();
const { fail, ok } = useFeedback();
const products = ref<CatalogItem[]>([]);
const loading = ref(true);
const filter = ref('');
const category = ref<ItemCategory | 'all'>('all');

const categoryOptions = computed(() => [{ value: 'all', label: t('common.allCategories') }, ...CATEGORIES.map((c) => ({ value: c.id, label: t('categories.' + c.id) }))]);
const rows = computed(() => catalog.query({ text: filter.value ?? '', category: category.value, sort: 'name' }, products.value));
const columns = computed<QTableColumn<CatalogItem>[]>(() => [
  { name: 'image', label: '', field: 'id', align: 'left' },
  { name: 'name', label: t('admin.products.name'), field: (r) => productName(r), align: 'left', sortable: true },
  { name: 'category', label: t('admin.products.category'), field: 'category', align: 'left', sortable: true },
  { name: 'price', label: t('admin.products.price'), field: 'price', align: 'left', sortable: true },
  { name: 'stock', label: t('admin.products.stock'), field: 'stock', align: 'center', sortable: true },
  { name: 'enabled', label: t('admin.products.enabled'), field: 'enabled', align: 'center', sortable: true },
  { name: 'actions', label: '', field: 'id', align: 'right' },
]);

async function load(): Promise<void> {
  loading.value = true;
  try {
    products.value = await api.products.listAll();
  } catch (e) {
    fail(e);
  } finally {
    loading.value = false;
  }
}

async function refreshAll(): Promise<void> {
  await Promise.all([load(), catalog.load(true)]);
}

async function setStock(p: CatalogItem, v: number): Promise<void> {
  try {
    await api.products.setStock(p.id, v);
    await refreshAll();
    ok(t('admin.products.saved'));
  } catch (e) {
    fail(e);
  }
}

async function setEnabled(p: CatalogItem, v: boolean): Promise<void> {
  try {
    await api.products.setEnabled(p.id, v);
    await refreshAll();
  } catch (e) {
    fail(e);
  }
}

function remove(p: CatalogItem): void {
  $q.dialog({
    title: t('admin.products.deleteTitle'),
    message: t('admin.products.deleteConfirm', { name: productName(p) }),
    cancel: { flat: true, label: t('common.cancel') },
    ok: { label: t('common.delete'), color: 'negative', unelevated: true },
  }).onOk(() => {
    void (async () => {
    try {
      await api.products.remove(p.id);
      await refreshAll();
      ok(t('admin.products.deleted'));
    } catch (e) {
      fail(e);
    }
  })();
  });
}

onMounted(() => {
  void load();
  void catalog.ensureThumbnails();
});
</script>

<style scoped>
.name-link {
  color: var(--aq-text);
  text-decoration: none;
}
.name-link:hover {
  color: var(--aq-turquoise);
}
</style>
