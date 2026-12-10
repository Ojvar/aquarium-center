<template>
  <q-layout view="lHh LpR lFf" class="admin-layout">
    <q-header class="admin-header">
      <q-toolbar>
        <q-btn v-if="$q.screen.lt.md" flat round dense icon="menu" :aria-label="t('nav.menu')" @click="drawer = !drawer" />
        <div class="text-subtitle1 text-weight-bold q-ml-sm ellipsis">{{ title }}</div>
        <q-space />
        <LanguageSwitcher compact />
        <CurrencySwitcher />
        <q-btn flat no-caps rounded icon="storefront" :label="$q.screen.gt.xs ? t('admin.viewStore') : undefined" :to="{ name: 'home' }" />
        <AccountMenu />
      </q-toolbar>
    </q-header>

    <q-drawer v-model="drawer" show-if-above :width="248" :breakpoint="1024" class="admin-drawer">
      <div class="q-pa-md q-pb-lg"><BrandLogo light /></div>
      <div class="section-label q-px-md q-mb-xs">{{ t('admin.title') }}</div>
      <q-list class="q-px-sm">
        <q-item v-for="n in nav" :key="n.name" clickable :to="{ name: n.name }" :exact="n.exact" class="nav-item" active-class="nav-active" :data-test="'admin-nav-' + n.name">
          <q-item-section avatar><q-icon :name="n.icon" /></q-item-section>
          <q-item-section>{{ t(n.label) }}</q-item-section>
          <q-item-section v-if="n.name === 'admin-gallery' && pending" side>
            <q-badge color="accent" text-color="dark" rounded>{{ formatNumber(pending) }}</q-badge>
          </q-item-section>
        </q-item>
      </q-list>
      <div class="absolute-bottom q-pa-md text-caption drawer-foot">{{ t('admin.securityNote') }}</div>
    </q-drawer>

    <q-page-container>
      <q-page class="admin-page">
        <router-view />
      </q-page>
    </q-page-container>
  </q-layout>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import { useQuasar } from 'quasar';
import { useI18n } from 'vue-i18n';
import { useRoute } from 'vue-router';
import BrandLogo from '@/components/common/BrandLogo.vue';
import LanguageSwitcher from '@/components/common/LanguageSwitcher.vue';
import CurrencySwitcher from '@/components/common/CurrencySwitcher.vue';
import AccountMenu from '@/components/common/AccountMenu.vue';
import { useApi } from '@/services';
import { formatNumber } from '@/utils/format';

const $q = useQuasar();
const { t } = useI18n();
const route = useRoute();
const api = useApi();
const drawer = ref(false);
const pending = ref(0);

const nav = [
  { name: 'admin', label: 'admin.nav.overview', icon: 'space_dashboard', exact: true },
  { name: 'admin-products', label: 'admin.nav.products', icon: 'inventory_2', exact: false },
  { name: 'admin-tags', label: 'admin.nav.tags', icon: 'sell', exact: false },
  { name: 'admin-orders', label: 'admin.nav.orders', icon: 'receipt_long', exact: false },
  { name: 'admin-gallery', label: 'admin.nav.gallery', icon: 'collections', exact: false },
  { name: 'admin-settings', label: 'admin.nav.settings', icon: 'settings', exact: false },
];

const title = computed(() => (route.meta.titleKey ? t(route.meta.titleKey) : t('admin.title')));

async function refreshPending(): Promise<void> {
  try {
    pending.value = (await api.gallery.listAll('pending')).length;
  } catch {
    pending.value = 0;
  }
}
onMounted(refreshPending);
watch(() => route.fullPath, refreshPending);
</script>

<style scoped>
.admin-layout {
  background: #f3f6fa;
}
.admin-header {
  background: #fff;
  color: var(--aq-text);
  border-bottom: 1px solid var(--aq-border);
}
.admin-layout :deep(.q-drawer) {
  background: linear-gradient(180deg, #0b2545, #081a33);
  color: #c9d8e6;
}
.section-label {
  font-size: 0.7rem;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: #7f97ad;
}
.nav-item {
  border-radius: 10px;
  margin-bottom: 2px;
  color: #c9d8e6;
}
.nav-active {
  background: rgba(61, 219, 217, 0.14);
  color: #fff;
}
.nav-active .q-icon {
  color: var(--aq-aqua);
}
.drawer-foot {
  color: #7f97ad;
  line-height: 1.4;
}
.admin-page {
  max-width: 1320px;
  margin: 0 auto;
  padding: 24px 16px 48px;
}
</style>
