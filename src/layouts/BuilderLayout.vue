<template>
  <q-layout view="hHh LpR lFf" class="aquarium-layout">
    <q-header class="app-header">
      <q-toolbar class="q-px-sm q-gutter-x-xs no-wrap">
        <router-link :to="{ name: 'home' }" class="row items-center no-wrap home-link" :aria-label="t('nav.home')">
          <q-icon name="water" color="primary" size="26px" class="q-mx-xs" />
          <div class="brand q-mr-sm gt-sm">{{ t('app.brandA') }}<span class="text-primary">{{ t('app.brandB') }}</span></div>
        </router-link>

        <q-input v-model="design.name" dense borderless maxlength="60" class="design-name" input-class="text-weight-medium ellipsis" :aria-label="t('builder.designName')" data-test="design-name">
          <template v-if="$q.screen.gt.xs" #prepend><q-icon name="edit" size="16px" class="text-muted" /></template>
        </q-input>

        <q-space />

        <LanguageSwitcher compact />
        <CurrencySwitcher />
        <q-btn flat dense round icon="folder_open" :aria-label="t('account.nav.designs')" @click="ui.designsDialog = true">
          <q-tooltip>{{ t('account.nav.designs') }}</q-tooltip>
        </q-btn>
        <q-btn-dropdown split flat dense no-caps icon="save" :label="$q.screen.gt.sm ? t('builder.save') : undefined" :aria-label="t('builder.save')" data-test="save-design" @click="save">
          <q-list dense style="min-width: 210px">
            <q-item v-close-popup clickable @click="save">
              <q-item-section avatar><q-icon name="save" /></q-item-section>
              <q-item-section>{{ t('builder.save') }}</q-item-section>
            </q-item>
            <q-item v-close-popup clickable @click="saveAs">
              <q-item-section avatar><q-icon name="save_as" /></q-item-section>
              <q-item-section>{{ t('builder.saveAs') }}</q-item-section>
            </q-item>
            <q-item v-close-popup clickable @click="share">
              <q-item-section avatar><q-icon name="share" /></q-item-section>
              <q-item-section>{{ t('builder.share') }}</q-item-section>
            </q-item>
            <q-item v-close-popup clickable data-test="submit-gallery" @click="submitToGallery">
              <q-item-section avatar><q-icon name="upload" /></q-item-section>
              <q-item-section>{{ t('builder.submitGallery') }}</q-item-section>
            </q-item>
            <q-separator />
            <q-item v-close-popup clickable @click="startNew">
              <q-item-section avatar><q-icon name="note_add" /></q-item-section>
              <q-item-section>{{ t('builder.new') }}</q-item-section>
            </q-item>
          </q-list>
        </q-btn-dropdown>
        <q-btn v-if="$q.screen.gt.xs" flat dense round icon="shopping_bag" :to="{ name: 'cart' }" :aria-label="t('cart.title')">
          <q-badge v-if="cart.count" floating color="primary" text-color="dark" rounded>{{ formatNumber(cart.count) }}</q-badge>
        </q-btn>
        <q-btn
          unelevated
          rounded
          no-caps
          :dense="$q.screen.lt.sm"
          color="primary"
          text-color="dark"
          icon="add_shopping_cart"
          class="q-ml-xs order-btn"
          :label="formatPrice(design.total)"
          :aria-label="t('builder.addToCart')"
          data-test="header-add-to-cart"
          @click="addToCart"
        >
          <q-tooltip>{{ t('builder.addToCart') }}</q-tooltip>
        </q-btn>
      </q-toolbar>
    </q-header>

    <q-drawer v-model="ui.leftDrawer" side="left" show-if-above :breakpoint="1280" :width="300" class="panel-drawer">
      <LibraryPanel @added="onAdded" />
    </q-drawer>

    <q-drawer v-model="ui.rightDrawer" side="right" show-if-above :breakpoint="1280" :width="$q.screen.lt.sm ? $q.screen.width : 350" class="panel-drawer">
      <SidePanel />
    </q-drawer>

    <q-page-container>
      <router-view v-if="ready" />
      <div v-else class="fullscreen flex flex-center"><q-spinner-dots color="primary" size="48px" /></div>
    </q-page-container>

    <q-footer v-if="$q.screen.lt.lg" class="mobile-nav">
      <q-tabs dense no-caps indicator-color="transparent" active-color="primary" class="text-grey-5">
        <q-tab name="library" icon="widgets" :label="t('builder.library.title')" data-test="m-library" @click="ui.leftDrawer = true" />
        <q-tab name="item" icon="touch_app" :label="t('builder.tabs.item')" @click="ui.openSide('item')" />
        <q-tab name="tank" icon="tune" :label="t('builder.tabs.aquarium')" data-test="m-tank" @click="ui.openSide('tank')" />
        <q-tab name="summary" icon="receipt_long" :label="t('builder.tabs.summary')" data-test="m-summary" @click="ui.openSide('summary')">
          <q-badge v-if="design.items.length" floating color="primary" text-color="dark">{{ formatNumber(design.items.length) }}</q-badge>
        </q-tab>
      </q-tabs>
    </q-footer>

    <SavedDesignsDialog v-model="ui.designsDialog" />
    <SubmitDesignDialog v-model="ui.submitDialog" :design="submitDesign" />
    <CompareDialog />
  </q-layout>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useQuasar } from 'quasar';
import { useI18n } from 'vue-i18n';
import { useRoute, useRouter } from 'vue-router';
import type { AquariumDesign } from '@/types';
import LibraryPanel from '@/components/LibraryPanel.vue';
import SidePanel from '@/components/SidePanel.vue';
import SavedDesignsDialog from '@/components/SavedDesignsDialog.vue';
import SubmitDesignDialog from '@/components/gallery/SubmitDesignDialog.vue';
import CompareDialog from '@/components/CompareDialog.vue';
import LanguageSwitcher from '@/components/common/LanguageSwitcher.vue';
import CurrencySwitcher from '@/components/common/CurrencySwitcher.vue';
import { useApi } from '@/services';
import { decodeDesign } from '@/domain/shareCodec';
import { useCatalogStore } from '@/stores/catalog';
import { useDesignStore } from '@/stores/design';
import { useSavedDesignsStore } from '@/stores/savedDesigns';
import { useAuthStore } from '@/stores/auth';
import { useCartStore } from '@/stores/cart';
import { useUiStore } from '@/stores/ui';
import { useDraftAutosave } from '@/composables/useDraftAutosave';
import { useDesignActions } from '@/composables/useDesignActions';
import { useKeyboardShortcuts } from '@/composables/useKeyboardShortcuts';
import { useFeedback } from '@/composables/useFeedback';
import { createId } from '@/utils/id';
import { formatNumber, formatPrice } from '@/utils/format';

const $q = useQuasar();
const { t } = useI18n();
const route = useRoute();
const router = useRouter();
const api = useApi();
const catalog = useCatalogStore();
const design = useDesignStore();
const saved = useSavedDesignsStore();
const auth = useAuthStore();
const cart = useCartStore();
const ui = useUiStore();
const { restore } = useDraftAutosave();
const { save, saveAs, startNew, share, addToCart, submitToGallery, captureThumbnail } = useDesignActions();
const { fail, info } = useFeedback();
useKeyboardShortcuts();
const ready = ref(false);

const submitDesign = computed<AquariumDesign | null>(() => (ui.submitDialog ? design.toDesign(captureThumbnail()) : null));

function asCopy(d: AquariumDesign, name: string): AquariumDesign {
  const now = new Date().toISOString();
  return { ...d, id: createId('d_'), name, createdAt: now, updatedAt: now, ownerId: undefined, thumbnail: undefined };
}

/** Deep links: ?design= (own saved), ?gallery= (& remix), ?d= (share code), ?theme=, ?random=, ?add=, ?new= */
async function handleQuery(): Promise<void> {
  const q = route.query;
  const str = (v: unknown): string | null => (typeof v === 'string' && v ? v : null);
  try {
    if (str(q.design) && auth.isLoggedIn) {
      await saved.refresh();
      const d = saved.designs.find((x) => x.id === q.design);
      if (d) design.loadDesign(d);
      else restore();
    } else if (str(q.gallery)) {
      const entry = await api.gallery.get(str(q.gallery)!);
      const remix = q.remix === '1';
      design.loadDesign(asCopy(entry.design, remix ? t('builder.remixName', { name: entry.title }) : entry.title), false);
      design.sourceTitle = entry.title;
      info(t(remix ? 'builder.remixing' : 'builder.openedFromGallery', { name: entry.title }));
    } else if (str(q.d)) {
      const decoded = decodeDesign(str(q.d)!);
      if (decoded) {
        design.loadDesign(asCopy(decoded, decoded.name), false);
        info(t('share.opened', { name: decoded.name }));
      } else {
        fail(new Error('invalid share'));
        restore();
      }
    } else if (str(q.theme)) {
      design.newDesign();
      design.applyTheme(str(q.theme)!);
      design.name = t('themes.' + str(q.theme)! + '.name');
    } else if (q.random === '1') {
      design.newDesign();
      design.randomize();
    } else if (q.new === '1') {
      design.newDesign();
    } else {
      restore();
      if (str(q.add)) design.addItem(str(q.add)!);
    }
  } catch (e) {
    fail(e);
    restore();
  }
  if (Object.keys(q).length) await router.replace({ query: {} });
}

onMounted(async () => {
  await catalog.load();
  await handleQuery();
  ready.value = true;
  void catalog.ensureThumbnails();
});

function onAdded(): void {
  if ($q.screen.lt.lg) ui.leftDrawer = false;
}
</script>

<style scoped>
.home-link {
  text-decoration: none;
  color: inherit;
}
.brand {
  font-weight: 700;
  font-size: 1.05rem;
  letter-spacing: 0.01em;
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
