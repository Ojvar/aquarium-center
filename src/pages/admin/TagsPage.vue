<template>
  <div>
    <h1 class="aq-page-title">{{ t('admin.tags.title') }}</h1>
    <div class="aq-subtitle q-mb-lg">{{ t('admin.tags.subtitle') }}</div>
    <div class="row q-col-gutter-lg">
      <div class="col-12 col-md-7">
        <StateView :loading="loading" :empty="!tags.length" empty-icon="sell">
          <div class="aq-card">
            <q-list separator>
              <q-item v-for="tg in tags" :key="tg.tag">
                <q-item-section avatar><q-icon name="sell" color="primary" /></q-item-section>
                <q-item-section>
                  <q-item-label class="text-weight-medium">#{{ tg.tag }}</q-item-label>
                  <q-item-label caption>{{ t('admin.tags.count', { n: formatNumber(tg.count) }) }}</q-item-label>
                </q-item-section>
                <q-item-section side class="row no-wrap">
                  <div>
                    <q-btn flat round dense icon="edit" color="primary" :aria-label="t('common.edit')" @click="rename(tg.tag)" />
                    <q-btn flat round dense icon="delete_outline" color="negative" :aria-label="t('common.delete')" @click="remove(tg.tag)" />
                  </div>
                </q-item-section>
              </q-item>
            </q-list>
          </div>
        </StateView>
      </div>
      <div class="col-12 col-md-5">
        <div class="aq-card q-pa-lg">
          <div class="text-subtitle1 text-weight-bold q-mb-sm">{{ t('admin.tags.categories') }}</div>
          <div class="text-caption text-muted q-mb-md">{{ t('admin.tags.categoriesHint') }}</div>
          <q-list dense>
            <q-item v-for="c in CATEGORIES" :key="c.id" class="q-px-none">
              <q-item-section avatar><q-icon :name="c.icon" color="secondary" /></q-item-section>
              <q-item-section>{{ t('categories.' + c.id) }}</q-item-section>
              <q-item-section side><q-badge :color="c.builder ? 'primary' : 'grey-6'" :label="c.builder ? t('admin.tags.builder') : t('admin.tags.storeOnly')" /></q-item-section>
            </q-item>
          </q-list>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { useQuasar } from 'quasar';
import { useI18n } from 'vue-i18n';
import StateView from '@/components/common/StateView.vue';
import { CATEGORIES } from '@/data/catalog';
import { useApi } from '@/services';
import type { TagInfo } from '@/services/api/products';
import { useCatalogStore } from '@/stores/catalog';
import { useFeedback } from '@/composables/useFeedback';
import { formatNumber } from '@/utils/format';

const $q = useQuasar();
const { t } = useI18n();
const api = useApi();
const catalog = useCatalogStore();
const { fail, ok } = useFeedback();
const tags = ref<TagInfo[]>([]);
const loading = ref(true);

async function load(): Promise<void> {
  loading.value = true;
  try {
    tags.value = await api.products.tags();
  } catch (e) {
    fail(e);
  } finally {
    loading.value = false;
  }
}

function rename(tag: string): void {
  $q.dialog({
    title: t('admin.tags.rename'),
    prompt: { model: tag, type: 'text', isValid: (v: string) => /^[\p{L}\p{N}-]{1,24}$/u.test(v.trim()) },
    cancel: { flat: true, label: t('common.cancel') },
    ok: { label: t('common.save'), unelevated: true },
  }).onOk((v: string) => {
    void (async () => {
    try {
      await api.products.renameTag(tag, v);
      await Promise.all([load(), catalog.load(true)]);
      ok(t('admin.tags.renamed'));
    } catch (e) {
      fail(e);
    }
  })();
  });
}

function remove(tag: string): void {
  $q.dialog({
    title: t('admin.tags.delete'),
    message: t('admin.tags.deleteConfirm', { tag }),
    cancel: { flat: true, label: t('common.cancel') },
    ok: { label: t('common.delete'), color: 'negative', unelevated: true },
  }).onOk(() => {
    void (async () => {
    try {
      await api.products.deleteTag(tag);
      await Promise.all([load(), catalog.load(true)]);
    } catch (e) {
      fail(e);
    }
  })();
  });
}

onMounted(load);
</script>
