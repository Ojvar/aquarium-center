<template>
  <div>
    <div class="row items-center q-mb-md">
      <div class="aq-subtitle">{{ t('designs.subtitle') }}</div>
      <q-space />
      <q-btn unelevated rounded no-caps color="primary" icon="add" :label="t('designs.new')" :to="{ name: 'builder', query: { new: '1' } }" />
    </div>
    <StateView :loading="saved.loading && !saved.designs.length" :error="saved.error" :retry="saved.refresh" :empty="!saved.designs.length" empty-icon="view_in_ar" :empty-title="t('designs.empty')" :empty-text="t('designs.emptyHint')">
      <div class="grid">
        <DesignCard v-for="d in saved.designs" :key="d.id" :design="d" :title="d.name" :subtitle="t('designs.updated', { date: formatDate(d.updatedAt) })" :entry-id="d.id">
          <template #actions>
            <q-btn flat dense no-caps color="primary" icon="edit" :label="t('designs.open')" :to="{ name: 'builder', query: { design: d.id } }" />
            <q-space />
            <q-btn flat dense round color="grey-7" icon="upload" :aria-label="t('designs.submit')" :data-test="'submit-' + d.id" @click="submit(d)"><q-tooltip>{{ t('designs.submit') }}</q-tooltip></q-btn>
            <q-btn flat dense round color="grey-7" icon="add_shopping_cart" :aria-label="t('designs.addToCart')" @click="toCart(d)"><q-tooltip>{{ t('designs.addToCart') }}</q-tooltip></q-btn>
            <q-btn flat dense round color="grey-7" icon="more_vert" :aria-label="t('common.more')">
              <q-menu>
                <q-list dense style="min-width: 170px">
                  <q-item v-close-popup clickable @click="rename(d)"><q-item-section avatar><q-icon name="drive_file_rename_outline" /></q-item-section><q-item-section>{{ t('designs.rename') }}</q-item-section></q-item>
                  <q-item v-close-popup clickable @click="duplicate(d)"><q-item-section avatar><q-icon name="content_copy" /></q-item-section><q-item-section>{{ t('designs.duplicate') }}</q-item-section></q-item>
                  <q-item v-close-popup clickable @click="share(d)"><q-item-section avatar><q-icon name="share" /></q-item-section><q-item-section>{{ t('designs.share') }}</q-item-section></q-item>
                  <q-separator />
                  <q-item v-close-popup clickable class="text-negative" @click="remove(d)"><q-item-section avatar><q-icon name="delete" color="negative" /></q-item-section><q-item-section>{{ t('common.delete') }}</q-item-section></q-item>
                </q-list>
              </q-menu>
            </q-btn>
          </template>
        </DesignCard>
      </div>
      <template #empty-action>
        <q-btn unelevated rounded no-caps color="primary" icon="view_in_ar" :label="t('home.ctaBuild')" :to="{ name: 'builder' }" />
      </template>
    </StateView>
    <SubmitDesignDialog v-model="submitOpen" :design="submitting" />
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { useQuasar } from 'quasar';
import { useI18n } from 'vue-i18n';
import type { AquariumDesign } from '@/types';
import DesignCard from '@/components/gallery/DesignCard.vue';
import SubmitDesignDialog from '@/components/gallery/SubmitDesignDialog.vue';
import StateView from '@/components/common/StateView.vue';
import { useSavedDesignsStore } from '@/stores/savedDesigns';
import { useCartStore } from '@/stores/cart';
import { useFeedback } from '@/composables/useFeedback';
import { shareUrl } from '@/utils/share';
import { formatDate } from '@/utils/format';

const $q = useQuasar();
const { t } = useI18n();
const saved = useSavedDesignsStore();
const cart = useCartStore();
const { fail, ok, info } = useFeedback();
const submitOpen = ref(false);
const submitting = ref<AquariumDesign | null>(null);

function submit(d: AquariumDesign): void {
  submitting.value = d;
  submitOpen.value = true;
}

function toCart(d: AquariumDesign): void {
  const short = cart.addDesign(d);
  if (short.length) info(t('cart.partiallyAdded', { n: short.length }));
  else ok(t('cart.designAdded'));
}

function rename(d: AquariumDesign): void {
  $q.dialog({
    title: t('designs.rename'),
    prompt: { model: d.name, type: 'text', isValid: (v: string) => v.trim().length > 0 && v.length <= 60 },
    cancel: { flat: true, label: t('common.cancel') },
    ok: { label: t('common.save'), unelevated: true },
  }).onOk((v: string) => {
    void (async () => {
    try {
      await saved.rename(d.id, v.trim());
    } catch (e) {
      fail(e);
    }
  })();
  });
}

async function duplicate(d: AquariumDesign): Promise<void> {
  try {
    await saved.duplicate(d.id, t('designs.copyName', { name: d.name }));
    ok(t('designs.duplicated'));
  } catch (e) {
    fail(e);
  }
}

async function share(d: AquariumDesign): Promise<void> {
  const url = shareUrl(d);
  try {
    await navigator.clipboard.writeText(url);
    ok(t('share.copied'));
  } catch {
    $q.dialog({ title: t('share.title'), message: url });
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
    } catch (e) {
      fail(e);
    }
  })();
  });
}

onMounted(() => void saved.refresh());
</script>

<style scoped>
.grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 18px;
}
</style>
