<template>
  <q-page class="aq-page">
    <StateView :loading="loading" :error="error ? t('errors.designNotFound') : false" :retry="load">
      <template v-if="entry">
        <q-btn flat no-caps color="primary" icon="arrow_back" class="q-mb-sm flip-rtl" :label="t('gallery.back')" :to="{ name: 'gallery', query: { tab: entry.kind } }" />
        <div class="row q-col-gutter-lg">
          <div class="col-12 col-md-8">
            <DesignViewer :design="entry.design" class="viewer" />
            <div class="text-caption text-muted q-mt-xs"><q-icon name="threed_rotation" /> {{ t('gallery.viewerHint') }}</div>
          </div>
          <div class="col-12 col-md-4">
            <div class="aq-card q-pa-lg">
              <div class="row q-gutter-xs q-mb-sm">
                <q-badge :color="entry.kind === 'official' ? 'secondary' : 'primary'" :label="t('gallery.' + entry.kind)" />
                <q-badge v-if="entry.featured" color="accent" text-color="dark" :label="t('gallery.featured')" />
                <q-badge v-if="entry.status !== 'approved'" color="orange" :label="t('galleryStatus.' + entry.status)" />
              </div>
              <h1 class="text-h5 text-weight-bold q-my-sm" data-test="entry-title">{{ entry.title }}</h1>
              <div class="text-muted">{{ t('gallery.by', { name: entry.authorName }) }} · {{ formatDate(entry.createdAt, false) }}</div>
              <p v-if="entry.description" class="q-mt-md">{{ entry.description }}</p>
              <div class="row items-baseline justify-between q-mt-md">
                <span class="text-muted">{{ t('gallery.estimatedPrice') }}</span>
                <span class="text-h5 text-weight-bold tabular text-primary">{{ formatPrice(total) }}</span>
              </div>
              <div class="text-caption text-muted">{{ t('gallery.stats', { items: formatNumber(entry.design.items.length), litres: formatNumber(litres) }) }}</div>
              <div class="column q-gutter-sm q-mt-lg">
                <q-btn unelevated rounded no-caps color="primary" icon="view_in_ar" :label="t('gallery.openInBuilder')" data-test="open-in-builder" @click="openInBuilder(entry, false)" />
                <q-btn outline rounded no-caps color="secondary" icon="auto_fix_high" :label="t('gallery.remix')" @click="openInBuilder(entry, true)" />
                <q-btn outline rounded no-caps color="primary" icon="add_shopping_cart" :label="t('gallery.addAllToCart')" @click="addAll" />
                <q-btn flat rounded no-caps :color="liked(entry) ? 'negative' : 'grey-8'" :icon="liked(entry) ? 'favorite' : 'favorite_border'" :label="t('gallery.likes', { n: formatNumber(entry.likes.length) })" @click="like" />
              </div>
            </div>
            <div class="aq-card q-pa-md q-mt-md">
              <div class="text-subtitle2 text-weight-bold q-mb-sm">{{ t('gallery.billOfMaterials') }}</div>
              <q-list dense>
                <q-item v-for="l in lines" :key="l.key" class="q-px-none">
                  <q-item-section>{{ l.label }}</q-item-section>
                  <q-item-section side class="tabular">× {{ formatNumber(l.quantity) }}</q-item-section>
                  <q-item-section side class="tabular text-dark">{{ formatPrice(l.total) }}</q-item-section>
                </q-item>
              </q-list>
            </div>
          </div>
        </div>
      </template>
    </StateView>
  </q-page>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import type { GalleryEntry } from '@/types';
import DesignViewer from '@/components/gallery/DesignViewer.vue';
import StateView from '@/components/common/StateView.vue';
import { useApi } from '@/services';
import { useCartStore } from '@/stores/cart';
import { useCatalogStore } from '@/stores/catalog';
import { useGalleryActions } from '@/composables/useGalleryActions';
import { useFeedback } from '@/composables/useFeedback';
import { tankLitres } from '@/domain/pricing';
import { computePriceLines, sumLines } from '@/utils/pricing';
import { formatDate, formatNumber, formatPrice } from '@/utils/format';

const props = defineProps<{ id: string }>();
const { t } = useI18n();
const api = useApi();
const cart = useCartStore();
const catalog = useCatalogStore();
const { ok, info } = useFeedback();
const { liked, toggleLike, openInBuilder } = useGalleryActions();

const entry = ref<GalleryEntry | null>(null);
const loading = ref(true);
const error = ref(false);

const lines = computed(() => (entry.value ? computePriceLines(entry.value.design, (id) => catalog.get(id), catalog.tankPresets) : []));
const total = computed(() => sumLines(lines.value));
const litres = computed(() => (entry.value ? tankLitres(entry.value.design.tank) : 0));

async function load(): Promise<void> {
  loading.value = true;
  try {
    entry.value = await api.gallery.get(props.id);
    error.value = false;
  } catch {
    error.value = true;
  } finally {
    loading.value = false;
  }
}

async function like(): Promise<void> {
  if (!entry.value) return;
  const updated = await toggleLike(entry.value);
  if (updated) entry.value = updated;
}

function addAll(): void {
  if (!entry.value) return;
  const short = cart.addDesign(entry.value.design);
  if (short.length) info(t('cart.partiallyAdded', { n: short.length }));
  else ok(t('cart.designAdded'));
}

watch(() => props.id, load);
onMounted(load);
</script>

<style scoped>
.viewer {
  height: min(62vh, 560px);
}
</style>
