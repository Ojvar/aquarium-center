<template>
  <q-page class="aq-page">
    <div class="row items-end q-col-gutter-md q-mb-md">
      <div class="col-12 col-md">
        <h1 class="aq-page-title">{{ t('gallery.title') }}</h1>
        <div class="aq-subtitle">{{ t('gallery.subtitle') }}</div>
      </div>
      <div class="col-12 col-md-auto row q-gutter-sm items-center">
        <q-select v-model="sort" dense outlined rounded emit-value map-options :options="sortOptions" :label="t('shop.sort')" style="min-width: 160px" />
        <q-btn unelevated rounded no-caps color="primary" icon="upload" :label="t('gallery.submitCta')" :to="auth.isLoggedIn ? { name: 'account-designs' } : { name: 'login', query: { redirect: '/account/designs' } }" />
      </div>
    </div>
    <q-tabs v-model="tab" no-caps align="left" active-color="primary" indicator-color="primary" class="q-mb-lg tabs">
      <q-tab name="official" icon="verified" :label="t('gallery.official')" data-test="tab-official" />
      <q-tab name="community" icon="groups" :label="t('gallery.community')" data-test="tab-community" />
    </q-tabs>
    <StateView :loading="loading" :error="error" :retry="load" :empty="!visible.length" empty-icon="collections" :empty-title="t('gallery.empty')">
      <div class="grid">
        <DesignCard
          v-for="e in visible"
          :key="e.id"
          :design="e.design"
          :title="e.title"
          :subtitle="t('gallery.by', { name: e.authorName }) + ' · ' + formatDate(e.createdAt, false)"
          :entry-id="e.id"
          :to="{ name: 'gallery-entry', params: { id: e.id } }"
        >
          <template #chips>
            <q-badge v-if="e.featured" color="accent" text-color="dark"><q-icon name="star" size="12px" class="q-mr-xs" />{{ t('gallery.featured') }}</q-badge>
          </template>
          <template #actions>
            <q-btn flat dense no-caps :color="liked(e) ? 'negative' : 'grey-7'" :icon="liked(e) ? 'favorite' : 'favorite_border'" :label="formatNumber(e.likes.length)" :aria-label="t('gallery.like')" @click="like(e)" />
            <q-space />
            <q-btn flat dense no-caps color="primary" icon="threed_rotation" :label="t('gallery.view')" :to="{ name: 'gallery-entry', params: { id: e.id } }" />
            <q-btn flat dense no-caps color="secondary" icon="auto_fix_high" :label="t('gallery.remix')" @click="openInBuilder(e, true)" />
          </template>
        </DesignCard>
      </div>
    </StateView>
  </q-page>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRoute, useRouter } from 'vue-router';
import type { GalleryEntry, GalleryKind } from '@/types';
import DesignCard from '@/components/gallery/DesignCard.vue';
import StateView from '@/components/common/StateView.vue';
import { useApi } from '@/services';
import { useAuthStore } from '@/stores/auth';
import { useGalleryActions } from '@/composables/useGalleryActions';
import { formatDate, formatNumber } from '@/utils/format';

const { t } = useI18n();
const api = useApi();
const auth = useAuthStore();
const route = useRoute();
const router = useRouter();
const { liked, toggleLike, openInBuilder } = useGalleryActions();

const tab = ref<GalleryKind>(route.query.tab === 'community' ? 'community' : 'official');
const sort = ref<'featured' | 'popular' | 'newest'>('featured');
const entries = ref<GalleryEntry[]>([]);
const loading = ref(true);
const error = ref(false);

const sortOptions = computed(() => (['featured', 'popular', 'newest'] as const).map((v) => ({ value: v, label: t('gallery.sort.' + v) })));

const visible = computed(() => {
  const list = entries.value.filter((e) => e.kind === tab.value);
  if (sort.value === 'popular') return [...list].sort((a, b) => b.likes.length - a.likes.length);
  if (sort.value === 'newest') return [...list].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return list;
});

async function load(): Promise<void> {
  loading.value = true;
  try {
    entries.value = await api.gallery.listPublic();
    error.value = false;
  } catch {
    error.value = true;
  } finally {
    loading.value = false;
  }
}

async function like(e: GalleryEntry): Promise<void> {
  const updated = await toggleLike(e);
  if (updated) entries.value = entries.value.map((x) => (x.id === updated.id ? updated : x));
}

watch(tab, (v) => void router.replace({ query: { tab: v } }));
onMounted(load);
</script>

<style scoped>
.tabs {
  border-bottom: 1px solid var(--aq-border);
}
.grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(290px, 1fr));
  gap: 18px;
}
</style>
