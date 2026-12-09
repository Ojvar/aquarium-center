<template>
  <div>
    <div class="row items-center q-mb-md q-col-gutter-sm">
      <div class="col-12 col-md">
        <h1 class="aq-page-title">{{ t('admin.gallery.title') }}</h1>
        <div class="aq-subtitle">{{ t('admin.gallery.subtitle') }}</div>
      </div>
      <div class="col-12 col-md-auto">
        <q-btn unelevated rounded no-caps color="primary" icon="add" :label="t('admin.gallery.publishOfficial')" @click="openPublish" />
      </div>
    </div>
    <q-tabs v-model="tab" no-caps align="left" active-color="primary" indicator-color="primary" class="q-mb-lg tabs">
      <q-tab name="pending" icon="hourglass_top" :label="t('admin.gallery.pending')" data-test="admin-tab-pending">
        <q-badge v-if="counts.pending" color="accent" text-color="dark" floating>{{ formatNumber(counts.pending) }}</q-badge>
      </q-tab>
      <q-tab name="community" icon="groups" :label="t('gallery.community')" />
      <q-tab name="official" icon="verified" :label="t('gallery.official')" />
      <q-tab name="rejected" icon="block" :label="t('galleryStatus.rejected')" />
    </q-tabs>
    <StateView :loading="loading" :empty="!visible.length" empty-icon="collections" :empty-title="t('admin.gallery.empty')">
      <div class="grid">
        <DesignCard v-for="e in visible" :key="e.id" :design="e.design" :title="e.title" :subtitle="t('gallery.by', { name: e.authorName }) + ' · ' + formatDate(e.createdAt, false)" :entry-id="e.id" :to="{ name: 'gallery-entry', params: { id: e.id } }">
          <template #chips>
            <q-badge v-if="e.featured" color="accent" text-color="dark" :label="t('gallery.featured')" />
            <q-badge :color="e.kind === 'official' ? 'secondary' : 'primary'" :label="t('gallery.' + e.kind)" />
          </template>
          <template #actions>
            <template v-if="e.status === 'pending'">
              <q-btn unelevated dense rounded no-caps color="positive" icon="check" :label="t('admin.gallery.approve')" :data-test="'approve-' + e.id" @click="review(e, 'approved')" />
              <q-btn outline dense rounded no-caps color="negative" icon="close" :label="t('admin.gallery.reject')" @click="reject(e)" />
            </template>
            <template v-else-if="e.status === 'approved'">
              <q-btn flat dense no-caps :color="e.featured ? 'orange-8' : 'grey-8'" :icon="e.featured ? 'star' : 'star_border'" :label="e.featured ? t('admin.gallery.unfeature') : t('admin.gallery.feature')" @click="feature(e)" />
              <q-btn flat dense round icon="edit" color="primary" :aria-label="t('common.edit')" @click="edit(e)" />
            </template>
            <template v-else>
              <q-btn flat dense no-caps color="positive" icon="undo" :label="t('admin.gallery.approve')" @click="review(e, 'approved')" />
            </template>
            <q-space />
            <q-btn flat dense round icon="delete_outline" color="negative" :aria-label="t('common.delete')" @click="remove(e)" />
          </template>
        </DesignCard>
      </div>
    </StateView>

    <q-dialog v-model="publishOpen">
      <q-card style="width: 520px; max-width: 94vw">
        <q-form greedy @submit="publish">
          <q-card-section>
            <div class="text-h6 text-weight-bold">{{ t('admin.gallery.publishOfficial') }}</div>
            <div class="text-caption text-muted">{{ t('admin.gallery.publishHint') }}</div>
          </q-card-section>
          <q-card-section class="q-pt-none column q-gutter-y-sm">
            <q-select v-model="publishDesignId" outlined emit-value map-options :options="designOptions" :label="t('admin.gallery.chooseDesign')" :rules="[(v: string | null) => !!v || t('validation.required')]" />
            <q-input v-model="publishTitle" outlined maxlength="60" :label="t('submit.designTitle')" :rules="[rule(isRequired)]" />
            <q-input v-model="publishDescription" outlined type="textarea" autogrow maxlength="400" :label="t('submit.description')" />
          </q-card-section>
          <q-card-actions align="right">
            <q-btn v-close-popup flat no-caps :label="t('common.cancel')" />
            <q-btn type="submit" unelevated rounded no-caps color="primary" :label="t('admin.gallery.publish')" />
          </q-card-actions>
        </q-form>
      </q-card>
    </q-dialog>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useQuasar } from 'quasar';
import { useI18n } from 'vue-i18n';
import type { GalleryEntry } from '@/types';
import DesignCard from '@/components/gallery/DesignCard.vue';
import StateView from '@/components/common/StateView.vue';
import { isRequired } from '@/domain/validation';
import { useApi } from '@/services';
import { useSavedDesignsStore } from '@/stores/savedDesigns';
import { useFeedback, useRules } from '@/composables/useFeedback';
import { formatDate, formatNumber } from '@/utils/format';

const $q = useQuasar();
const { t } = useI18n();
const api = useApi();
const saved = useSavedDesignsStore();
const { fail, ok } = useFeedback();
const rule = useRules();
const entries = ref<GalleryEntry[]>([]);
const loading = ref(true);
const tab = ref<'pending' | 'community' | 'official' | 'rejected'>('pending');
const publishOpen = ref(false);
const publishDesignId = ref<string | null>(null);
const publishTitle = ref('');
const publishDescription = ref('');

const counts = computed(() => ({ pending: entries.value.filter((e) => e.status === 'pending').length }));
const visible = computed(() =>
  entries.value.filter((e) => {
    if (tab.value === 'pending') return e.status === 'pending';
    if (tab.value === 'rejected') return e.status === 'rejected';
    return e.status === 'approved' && e.kind === tab.value;
  }),
);
const designOptions = computed(() => saved.designs.map((d) => ({ value: d.id, label: d.name })));

async function load(): Promise<void> {
  loading.value = true;
  try {
    entries.value = await api.gallery.listAll();
  } catch (e) {
    fail(e);
  } finally {
    loading.value = false;
  }
}

function replace(e: GalleryEntry): void {
  entries.value = entries.value.map((x) => (x.id === e.id ? e : x));
}

async function review(e: GalleryEntry, decision: 'approved' | 'rejected', note = ''): Promise<void> {
  try {
    replace(await api.gallery.review(e.id, decision, note));
    ok(t(decision === 'approved' ? 'admin.gallery.approved' : 'admin.gallery.rejected'));
  } catch (err) {
    fail(err);
  }
}

function reject(e: GalleryEntry): void {
  $q.dialog({
    title: t('admin.gallery.reject'),
    message: t('admin.gallery.rejectReason'),
    prompt: { model: '', type: 'text', isValid: (v: string) => v.length <= 300 },
    cancel: { flat: true, label: t('common.cancel') },
    ok: { label: t('admin.gallery.reject'), color: 'negative', unelevated: true },
  }).onOk((note: string) => void review(e, 'rejected', note));
}

async function feature(e: GalleryEntry): Promise<void> {
  try {
    replace(await api.gallery.setFeatured(e.id, !e.featured));
  } catch (err) {
    fail(err);
  }
}

function edit(e: GalleryEntry): void {
  $q.dialog({
    title: t('admin.gallery.editTitle'),
    prompt: { model: e.title, type: 'text', isValid: (v: string) => v.trim().length > 0 && v.length <= 60 },
    cancel: { flat: true, label: t('common.cancel') },
    ok: { label: t('common.save'), unelevated: true },
  }).onOk((title: string) => {
    void (async () => {
    try {
      replace(await api.gallery.update(e.id, { title, description: e.description }));
    } catch (err) {
      fail(err);
    }
  })();
  });
}

function remove(e: GalleryEntry): void {
  $q.dialog({
    title: t('common.delete'),
    message: t('admin.gallery.deleteConfirm', { title: e.title }),
    cancel: { flat: true, label: t('common.cancel') },
    ok: { label: t('common.delete'), color: 'negative', unelevated: true },
  }).onOk(() => {
    void (async () => {
    try {
      await api.gallery.remove(e.id);
      entries.value = entries.value.filter((x) => x.id !== e.id);
    } catch (err) {
      fail(err);
    }
  })();
  });
}

async function openPublish(): Promise<void> {
  await saved.refresh();
  publishDesignId.value = null;
  publishTitle.value = '';
  publishDescription.value = '';
  publishOpen.value = true;
}

async function publish(): Promise<void> {
  const design = saved.designs.find((d) => d.id === publishDesignId.value);
  if (!design) return;
  try {
    const entry = await api.gallery.publishOfficial({ design, title: publishTitle.value.trim(), description: publishDescription.value.trim() });
    entries.value = [entry, ...entries.value];
    publishOpen.value = false;
    tab.value = 'official';
    ok(t('admin.gallery.published'));
  } catch (err) {
    fail(err);
  }
}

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
