<template>
  <StateView :loading="loading" :error="error" :retry="load" :empty="!entries.length" empty-icon="collections" :empty-title="t('submissions.empty')" :empty-text="t('submissions.emptyHint')">
    <div class="grid">
      <DesignCard v-for="e in entries" :key="e.id" :design="e.design" :title="e.title" :subtitle="formatDate(e.createdAt)" :entry-id="e.id" :to="{ name: 'gallery-entry', params: { id: e.id } }">
        <template #chips>
          <q-badge :color="statusColor(e.status)" :label="t('galleryStatus.' + e.status)" :data-test="'submission-status-' + e.status" />
        </template>
        <template #actions>
          <div class="text-caption text-muted q-px-sm">
            <template v-if="e.reviewNote">{{ t('submissions.note', { note: e.reviewNote }) }}</template>
            <template v-else-if="e.status === 'pending'">{{ t('submissions.waiting') }}</template>
            <template v-else>{{ t('gallery.likes', { n: formatNumber(e.likes.length) }) }}</template>
          </div>
        </template>
      </DesignCard>
    </div>
    <template #empty-action>
      <q-btn unelevated rounded no-caps color="primary" icon="view_in_ar" :label="t('account.nav.designs')" :to="{ name: 'account-designs' }" />
    </template>
  </StateView>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import type { GalleryEntry, GalleryStatus } from '@/types';
import DesignCard from '@/components/gallery/DesignCard.vue';
import StateView from '@/components/common/StateView.vue';
import { useApi } from '@/services';
import { formatDate, formatNumber } from '@/utils/format';

const { t } = useI18n();
const api = useApi();
const entries = ref<GalleryEntry[]>([]);
const loading = ref(true);
const error = ref(false);

function statusColor(s: GalleryStatus): string {
  return s === 'approved' ? 'positive' : s === 'rejected' ? 'negative' : 'orange';
}

async function load(): Promise<void> {
  loading.value = true;
  try {
    entries.value = await api.gallery.mine();
    error.value = false;
  } catch {
    error.value = true;
  } finally {
    loading.value = false;
  }
}
onMounted(load);
</script>

<style scoped>
.grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 18px;
}
</style>
