<template>
  <q-btn v-if="!auth.user" :flat="!$q.screen.gt.xs" unelevated rounded no-caps color="secondary" :dense="$q.screen.lt.sm" icon="person" :label="$q.screen.gt.xs ? t('auth.login') : undefined" :to="{ name: 'login' }" data-test="login-btn" />
  <q-btn v-else flat round dense data-test="account-menu" :aria-label="t('account.title')">
    <q-avatar size="34px" color="primary" text-color="white" class="text-weight-bold">{{ initials }}</q-avatar>
    <q-menu anchor="bottom end" self="top end">
      <q-list style="min-width: 220px">
        <q-item>
          <q-item-section>
            <q-item-label class="text-weight-bold">{{ auth.user.name }}</q-item-label>
            <q-item-label caption>{{ auth.user.email }}</q-item-label>
          </q-item-section>
        </q-item>
        <q-separator />
        <q-item v-if="auth.isAdmin" v-close-popup clickable :to="{ name: 'admin' }" data-test="menu-admin">
          <q-item-section avatar><q-icon name="admin_panel_settings" color="primary" /></q-item-section>
          <q-item-section>{{ t('nav.admin') }}</q-item-section>
        </q-item>
        <q-item v-for="l in links" :key="l.name" v-close-popup clickable :to="{ name: l.name }">
          <q-item-section avatar><q-icon :name="l.icon" /></q-item-section>
          <q-item-section>{{ t(l.label) }}</q-item-section>
        </q-item>
        <q-separator />
        <q-item v-close-popup clickable data-test="logout" @click="logout">
          <q-item-section avatar><q-icon name="logout" /></q-item-section>
          <q-item-section>{{ t('auth.logout') }}</q-item-section>
        </q-item>
      </q-list>
    </q-menu>
  </q-btn>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useQuasar } from 'quasar';
import { useI18n } from 'vue-i18n';
import { useSession } from '@/composables/useSession';
import { useAuthStore } from '@/stores/auth';

const $q = useQuasar();
const { t } = useI18n();
const auth = useAuthStore();
const { logout } = useSession();

const links = [
  { name: 'account-profile', icon: 'person', label: 'account.nav.profile' },
  { name: 'account-orders', icon: 'receipt_long', label: 'account.nav.orders' },
  { name: 'account-designs', icon: 'view_in_ar', label: 'account.nav.designs' },
  { name: 'account-wishlist', icon: 'favorite', label: 'account.nav.wishlist' },
  { name: 'account-submissions', icon: 'collections', label: 'account.nav.submissions' },
];

const initials = computed(() =>
  (auth.user?.name ?? '?')
    .split(/\s+/)
    .map((p) => p[0] ?? '')
    .join('')
    .slice(0, 2)
    .toUpperCase(),
);
</script>
