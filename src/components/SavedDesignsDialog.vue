<template>
  <q-dialog v-model="open" :maximized="$q.screen.lt.sm" transition-show="slide-up" transition-hide="slide-down" @show="onShow">
    <q-card class="designs-card column no-wrap">
      <q-card-section class="row items-center q-pb-sm">
        <q-icon name="folder_open" color="primary" size="24px" class="q-mr-sm" />
        <div class="text-h6">{{ t('account.nav.designs') }}</div>
        <q-space />
        <q-btn v-if="auth.isLoggedIn" unelevated no-caps color="primary" text-color="dark" icon="save" :label="t('builder.saveCurrent')" @click="save" />
        <q-btn v-close-popup flat round dense icon="close" class="q-ml-sm" :aria-label="t('common.close')" />
      </q-card-section>
      <q-separator />
      <q-card-section class="col scroll">
        <div v-if="!auth.isLoggedIn" class="text-center q-pa-xl">
          <q-icon name="lock" size="44px" color="primary" />
          <div class="q-mt-sm">{{ t('builder.loginToSave') }}</div>
          <q-btn class="q-mt-md" unelevated rounded no-caps color="primary" text-color="dark" :label="t('auth.login')" :to="{ name: 'login', query: { redirect: '/builder' } }" />
        </div>
        <div v-else-if="saved.loading && !saved.designs.length" class="flex flex-center q-pa-xl"><q-spinner color="primary" size="36px" /></div>
        <div v-else-if="!saved.designs.length" class="text-center text-muted q-pa-xl">
          <q-icon name="inventory_2" size="44px" />
          <div class="q-mt-sm">{{ t('designs.empty') }}</div>
        </div>
        <div v-else class="grid">
          <q-card v-for="d in saved.designs" :key="d.id" flat class="design-card" :class="{ current: d.id === design.id }">
            <div class="thumb cursor-pointer" @click="openDesign(d)">
              <img v-if="thumbs.get(d)" :src="thumbs.get(d)!" :alt="d.name" />
              <q-icon v-else name="water" size="40px" color="primary" />
              <q-badge v-if="d.id === design.id" class="current-badge" color="primary" text-color="dark">{{ t('builder.openNow') }}</q-badge>
            </div>
            <q-card-section class="q-pa-sm">
              <div class="text-weight-medium ellipsis">{{ d.name }}</div>
              <div class="text-caption text-muted">{{ formatDate(d.updatedAt) }}</div>
              <div class="row items-center justify-between q-mt-xs">
                <span class="text-caption">{{ t('gallery.stats', { items: formatNumber(d.items.length), litres: formatNumber(tankLitres(d.tank)) }) }}</span>
                <span class="price-tag text-primary">{{ formatPrice(priceOf(d)) }}</span>
              </div>
            </q-card-section>
            <q-card-actions class="q-pt-none">
              <q-btn flat dense no-caps color="primary" icon="file_open" :label="t('designs.open')" @click="openDesign(d)" />
              <q-space />
              <q-btn flat round dense icon="content_copy" :aria-label="t('designs.duplicate')" @click="duplicate(d)" />
              <q-btn flat round dense icon="delete" color="negative" :aria-label="t('common.delete')" @click="remove(d)" />
            </q-card-actions>
          </q-card>
        </div>
      </q-card-section>
    </q-card>
  </q-dialog>
</template>

<script setup lang="ts">
import { useQuasar } from 'quasar';
import { useI18n } from 'vue-i18n';
import type { AquariumDesign } from '@/types';
import { useSavedDesignsStore } from '@/stores/savedDesigns';
import { useDesignStore } from '@/stores/design';
import { useCatalogStore } from '@/stores/catalog';
import { useAuthStore } from '@/stores/auth';
import { useDesignThumbsStore } from '@/stores/designThumbs';
import { useDesignActions } from '@/composables/useDesignActions';
import { useFeedback } from '@/composables/useFeedback';
import { tankLitres } from '@/domain/pricing';
import { computePriceLines, sumLines } from '@/utils/pricing';
import { formatDate, formatNumber, formatPrice } from '@/utils/format';

const open = defineModel<boolean>({ required: true });
const $q = useQuasar();
const { t } = useI18n();
const saved = useSavedDesignsStore();
const design = useDesignStore();
const catalog = useCatalogStore();
const auth = useAuthStore();
const thumbs = useDesignThumbsStore();
const { save } = useDesignActions();
const { fail, info } = useFeedback();

function onShow(): void {
  if (auth.isLoggedIn) void saved.refresh().then(() => saved.designs.forEach((d) => thumbs.request(d)));
}

function priceOf(d: AquariumDesign): number {
  return sumLines(computePriceLines(d, (id) => catalog.get(id), catalog.tankPresets));
}

function openDesign(d: AquariumDesign): void {
  design.loadDesign(d);
  open.value = false;
  info(t('builder.opened', { name: d.name }));
}

async function duplicate(d: AquariumDesign): Promise<void> {
  try {
    await saved.duplicate(d.id, t('designs.copyName', { name: d.name }));
  } catch (e) {
    fail(e);
  }
}

function remove(d: AquariumDesign): void {
  $q.dialog({
    title: t('designs.deleteTitle'),
    message: t('designs.deleteConfirm', { name: d.name }),
    cancel: { flat: true, label: t('common.cancel') },
    ok: { label: t('common.delete'), color: 'negative', unelevated: true },
  }).onOk(() => {
    void (async () => {
    try {
      await saved.remove(d.id);
      if (d.id === design.id) design.persisted = false;
    } catch (e) {
      fail(e);
    }
  })();
  });
}
</script>

<style scoped>
.designs-card {
  width: 880px;
  max-width: 96vw;
  max-height: 86vh;
}
.grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(230px, 1fr));
  gap: 12px;
}
.design-card {
  background: rgba(255, 255, 255, 0.035);
  border: 1px solid rgba(144, 224, 239, 0.12);
  border-radius: 12px;
  overflow: hidden;
}
.design-card.current {
  border-color: rgba(99, 230, 190, 0.6);
}
.thumb {
  position: relative;
  height: 130px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #0b2236;
}
.thumb img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.current-badge {
  position: absolute;
  top: 8px;
  left: 8px;
}
</style>
