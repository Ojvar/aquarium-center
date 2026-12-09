<template>
  <q-layout view="hHh LpR lFf" class="aquarium-layout">
    <q-header class="app-header">
      <q-toolbar class="q-px-sm q-gutter-x-xs no-wrap">
        <q-icon name="water" color="primary" size="26px" class="q-mx-xs" />
        <div class="brand q-mr-sm gt-sm">Aquarium<span class="text-primary">Builder</span></div>

        <q-input
          v-model="design.name"
          dense
          borderless
          maxlength="60"
          class="design-name"
          input-class="text-weight-medium ellipsis"
          aria-label="Design name"
        >
          <template v-if="$q.screen.gt.xs" #prepend
            ><q-icon name="edit" size="16px" class="text-muted"
          /></template>
        </q-input>

        <q-space />

        <q-btn
          v-if="$q.screen.gt.xs"
          flat
          dense
          round
          icon="note_add"
          aria-label="New design"
          @click="startNew"
        >
          <q-tooltip>New design</q-tooltip>
        </q-btn>
        <q-btn
          flat
          dense
          round
          icon="folder_open"
          aria-label="My designs"
          @click="ui.designsDialog = true"
        >
          <q-tooltip>My designs</q-tooltip>
        </q-btn>
        <q-btn-dropdown
          split
          flat
          dense
          no-caps
          icon="save"
          :label="$q.screen.gt.sm ? 'Save' : undefined"
          aria-label="Save design"
          @click="save"
        >
          <q-list dense>
            <q-item v-close-popup clickable @click="save">
              <q-item-section avatar><q-icon name="save" /></q-item-section>
              <q-item-section>Save</q-item-section>
            </q-item>
            <q-item v-close-popup clickable @click="saveAs">
              <q-item-section avatar><q-icon name="save_as" /></q-item-section>
              <q-item-section>Save as new…</q-item-section>
            </q-item>
            <q-item v-close-popup clickable @click="startNew">
              <q-item-section avatar><q-icon name="note_add" /></q-item-section>
              <q-item-section>New design</q-item-section>
            </q-item>
          </q-list>
        </q-btn-dropdown>
        <q-btn
          unelevated
          rounded
          no-caps
          :dense="$q.screen.lt.sm"
          color="primary"
          text-color="dark"
          icon="shopping_cart"
          class="q-ml-sm order-btn"
          :label="formatPrice(design.total)"
          aria-label="Review and order"
          @click="ui.orderDialog = true"
        >
          <q-tooltip>Review &amp; order</q-tooltip>
        </q-btn>
      </q-toolbar>
    </q-header>

    <q-drawer
      v-model="ui.leftDrawer"
      side="left"
      show-if-above
      :breakpoint="1280"
      :width="300"
      class="panel-drawer"
    >
      <LibraryPanel @added="onAdded" />
    </q-drawer>

    <q-drawer
      v-model="ui.rightDrawer"
      side="right"
      show-if-above
      :breakpoint="1280"
      :width="$q.screen.lt.sm ? $q.screen.width : 340"
      class="panel-drawer"
    >
      <SidePanel />
    </q-drawer>

    <q-page-container>
      <router-view v-if="catalog.loaded" />
      <div v-else class="fullscreen flex flex-center">
        <q-spinner-dots color="primary" size="48px" />
      </div>
    </q-page-container>

    <q-footer v-if="$q.screen.lt.lg" class="mobile-nav">
      <q-tabs
        dense
        no-caps
        indicator-color="transparent"
        active-color="primary"
        class="text-grey-5"
      >
        <q-tab name="library" icon="widgets" label="Library" @click="ui.leftDrawer = true" />
        <q-tab name="item" icon="touch_app" label="Item" @click="ui.openSide('item')" />
        <q-tab name="tank" icon="crop_square" label="Tank" @click="ui.openSide('tank')" />
        <q-tab name="summary" icon="receipt_long" label="Summary" @click="ui.openSide('summary')">
          <q-badge v-if="design.items.length" floating color="primary" text-color="dark">
            {{ design.items.length }}
          </q-badge>
        </q-tab>
      </q-tabs>
    </q-footer>

    <SavedDesignsDialog v-model="ui.designsDialog" />
    <OrderDialog v-model="ui.orderDialog" />
  </q-layout>
</template>

<script setup lang="ts">
import { onMounted } from 'vue';
import { useQuasar } from 'quasar';
import LibraryPanel from '@/components/LibraryPanel.vue';
import SidePanel from '@/components/SidePanel.vue';
import SavedDesignsDialog from '@/components/SavedDesignsDialog.vue';
import OrderDialog from '@/components/OrderDialog.vue';
import { useCatalogStore } from '@/stores/catalog';
import { useDesignStore } from '@/stores/design';
import { useUiStore } from '@/stores/ui';
import { useDraftAutosave } from '@/composables/useDraftAutosave';
import { useDesignActions } from '@/composables/useDesignActions';
import { useKeyboardShortcuts } from '@/composables/useKeyboardShortcuts';
import { formatPrice } from '@/utils/format';

const $q = useQuasar();
const catalog = useCatalogStore();
const design = useDesignStore();
const ui = useUiStore();
const { restore } = useDraftAutosave();
const { save, saveAs, startNew } = useDesignActions();
useKeyboardShortcuts();

onMounted(async () => {
  await catalog.load();
  restore();
  void catalog.generateThumbnails();
});

function onAdded(): void {
  // On small screens, close the library so the new item is visible.
  if ($q.screen.lt.lg) ui.leftDrawer = false;
}
</script>

<style scoped>
.brand {
  font-weight: 700;
  font-size: 1.05rem;
  letter-spacing: 0.02em;
}
.design-name {
  max-width: 260px;
  min-width: 70px;
  flex: 1 1 160px;
}
.order-btn :deep(.q-btn__content) {
  flex-wrap: nowrap;
  white-space: nowrap;
}
.order-btn {
  font-variant-numeric: tabular-nums;
}
.mobile-nav {
  background: rgba(7, 17, 28, 0.96);
  border-top: 1px solid rgba(144, 224, 239, 0.12);
  padding-bottom: env(safe-area-inset-bottom);
}
</style>
