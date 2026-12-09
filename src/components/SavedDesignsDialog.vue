<template>
  <q-dialog
    :model-value="modelValue"
    :maximized="$q.screen.lt.sm"
    transition-show="slide-up"
    transition-hide="slide-down"
    @update:model-value="(v) => emit('update:modelValue', v)"
    @show="saved.refresh()"
  >
    <q-card class="designs-card column no-wrap">
      <q-card-section class="row items-center q-pb-sm">
        <q-icon name="folder_open" color="primary" size="24px" class="q-mr-sm" />
        <div class="text-h6">My designs</div>
        <q-space />
        <q-btn
          unelevated
          no-caps
          color="primary"
          text-color="dark"
          icon="save"
          label="Save current"
          @click="saveCurrent"
        />
        <q-btn v-close-popup flat round dense icon="close" class="q-ml-sm" aria-label="Close" />
      </q-card-section>
      <q-separator />

      <q-card-section class="col scroll">
        <div v-if="saved.loading" class="flex flex-center q-pa-xl">
          <q-spinner color="primary" size="36px" />
        </div>
        <div v-else-if="!saved.designs.length" class="text-center text-muted q-pa-xl">
          <q-icon name="inventory_2" size="44px" />
          <div class="q-mt-sm">No saved designs yet.</div>
          <div class="text-caption">Designs are stored in this browser (localStorage).</div>
        </div>
        <div v-else class="grid">
          <q-card
            v-for="d in saved.designs"
            :key="d.id"
            flat
            class="design-card"
            :class="{ current: d.id === design.id }"
          >
            <div class="thumb cursor-pointer" @click="open(d)">
              <img v-if="d.thumbnail" :src="d.thumbnail" :alt="d.name" />
              <q-icon v-else name="water" size="40px" color="primary" />
              <q-badge
                v-if="d.id === design.id"
                class="current-badge"
                color="primary"
                text-color="dark"
                >Open</q-badge
              >
            </div>
            <q-card-section class="q-pa-sm">
              <div class="text-weight-medium ellipsis">{{ d.name }}</div>
              <div class="text-caption text-muted">{{ formatDate(d.updatedAt) }}</div>
              <div class="row items-center justify-between q-mt-xs">
                <span class="text-caption"
                  >{{ d.items.length }} items · {{ d.tank.width }}×{{ d.tank.height }}×{{
                    d.tank.depth
                  }}</span
                >
                <span class="price-tag text-primary">{{ formatPrice(priceOf(d)) }}</span>
              </div>
            </q-card-section>
            <q-card-actions class="q-pt-none">
              <q-btn
                flat
                dense
                no-caps
                color="primary"
                icon="file_open"
                label="Open"
                @click="open(d)"
              />
              <q-space />
              <q-btn flat round dense icon="edit" aria-label="Rename" @click="rename(d)" />
              <q-btn
                flat
                round
                dense
                icon="delete"
                color="negative"
                aria-label="Delete"
                @click="remove(d)"
              />
            </q-card-actions>
          </q-card>
        </div>
      </q-card-section>
    </q-card>
  </q-dialog>
</template>

<script setup lang="ts">
import { useQuasar } from 'quasar';
import type { AquariumDesign } from '@/types';
import { useSavedDesignsStore } from '@/stores/savedDesigns';
import { useDesignStore } from '@/stores/design';
import { useCatalogStore } from '@/stores/catalog';
import { useDesignActions } from '@/composables/useDesignActions';
import { computePriceLines, sumLines } from '@/utils/pricing';
import { formatDate, formatPrice } from '@/utils/format';

defineProps<{ modelValue: boolean }>();
const emit = defineEmits<{ 'update:modelValue': [value: boolean] }>();

const $q = useQuasar();
const saved = useSavedDesignsStore();
const design = useDesignStore();
const catalog = useCatalogStore();
const { save } = useDesignActions();

function priceOf(d: AquariumDesign): number {
  return sumLines(computePriceLines(d, (id) => catalog.get(id), catalog.tankPresets));
}

async function saveCurrent(): Promise<void> {
  await save();
}

function open(d: AquariumDesign): void {
  design.loadDesign(d);
  emit('update:modelValue', false);
  $q.notify({ icon: 'file_open', message: `Opened “${d.name}”`, color: 'secondary' });
}

function rename(d: AquariumDesign): void {
  $q.dialog({
    title: 'Rename design',
    prompt: { model: d.name, type: 'text', isValid: (v: string) => v.trim().length > 0 },
    cancel: true,
    dark: true,
  }).onOk((name: string) => {
    void saved.rename(d.id, name.trim()).then(() => {
      if (d.id === design.id) design.name = name.trim();
    });
  });
}

function remove(d: AquariumDesign): void {
  $q.dialog({
    title: 'Delete design?',
    message: `“${d.name}” will be permanently removed.`,
    cancel: true,
    dark: true,
    ok: { label: 'Delete', color: 'negative', unelevated: true },
  }).onOk(() => {
    void saved.remove(d.id).then(() => {
      if (d.id === design.id) design.persisted = false;
    });
  });
}
</script>

<style scoped>
.designs-card {
  width: 880px;
  max-width: 96vw;
  max-height: 88vh;
  background: #0b1724;
}
.grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
  gap: 14px;
}
.design-card {
  background: rgba(255, 255, 255, 0.035);
  border: 1px solid rgba(144, 224, 239, 0.1);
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
  background: #081420;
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
