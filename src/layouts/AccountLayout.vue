<template>
  <div class="aq-page">
    <div class="row items-center q-mb-md">
      <q-avatar size="52px" color="primary" text-color="white" class="text-weight-bold q-mr-md">{{ initial }}</q-avatar>
      <div>
        <h1 class="aq-page-title">{{ t('account.hello', { name: auth.user?.name ?? '' }) }}</h1>
        <div class="aq-subtitle">{{ auth.user?.email }}</div>
      </div>
    </div>
    <q-tabs align="left" no-caps inline-label outside-arrows mobile-arrows class="account-tabs q-mb-lg" active-color="primary" indicator-color="primary">
      <q-route-tab v-for="l in links" :key="l.name" :to="{ name: l.name }" :icon="l.icon" :label="t(l.label)" :exact="l.exact" />
    </q-tabs>
    <router-view />
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { useAuthStore } from '@/stores/auth';

const { t } = useI18n();
const auth = useAuthStore();
const initial = computed(() => (auth.user?.name ?? '?').slice(0, 1).toUpperCase());
const links = [
  { name: 'account-profile', icon: 'person', label: 'account.nav.profile', exact: true },
  { name: 'account-orders', icon: 'receipt_long', label: 'account.nav.orders', exact: false },
  { name: 'account-designs', icon: 'view_in_ar', label: 'account.nav.designs', exact: false },
  { name: 'account-wishlist', icon: 'favorite', label: 'account.nav.wishlist', exact: false },
  { name: 'account-submissions', icon: 'collections', label: 'account.nav.submissions', exact: false },
];
</script>

<style scoped>
.account-tabs {
  border-bottom: 1px solid var(--aq-border);
}
</style>
