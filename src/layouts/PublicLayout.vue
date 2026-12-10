<template>
  <q-layout view="hHh lpR fff" class="public-layout">
    <q-header class="public-header" :class="{ scrolled }">
      <q-toolbar class="header-bar">
        <q-btn v-if="$q.screen.lt.md" flat round dense icon="menu" :aria-label="t('nav.menu')" class="q-mr-xs" @click="drawer = !drawer" />
        <BrandLogo />
        <nav v-if="$q.screen.gt.sm" class="main-nav q-ml-lg row no-wrap">
          <router-link v-for="n in nav" :key="n.name" :to="{ name: n.name }" class="nav-link" active-class="active" :exact="n.exact">
            {{ t(n.label) }}
          </router-link>
        </nav>
        <q-space />
        <q-input
          v-if="$q.screen.gt.sm"
          v-model="search"
          dense
          outlined
          rounded
          class="header-search q-mr-sm"
          :placeholder="t('shop.searchPlaceholder')"
          maxlength="60"
          @keyup.enter="doSearch"
        >
          <template #prepend><q-icon name="search" /></template>
        </q-input>
        <LanguageSwitcher compact />
        <CurrencySwitcher />
        <q-btn flat round dense icon="shopping_bag" :to="{ name: 'cart' }" :aria-label="t('cart.title')" data-test="cart-btn">
          <q-badge v-if="cart.count" floating color="primary" rounded data-test="cart-count">{{ formatNumber(cart.count) }}</q-badge>
        </q-btn>
        <q-btn v-if="$q.screen.gt.xs" unelevated rounded no-caps color="primary" icon="view_in_ar" :label="t('nav.openBuilder')" :to="{ name: 'builder' }" class="q-mx-sm" />
        <AccountMenu />
      </q-toolbar>
    </q-header>

    <q-drawer v-model="drawer" overlay behavior="mobile" :width="290" class="mobile-drawer">
      <div class="q-pa-md"><BrandLogo /></div>
      <div class="q-px-md q-pb-sm">
        <q-input v-model="search" dense outlined rounded :placeholder="t('shop.searchPlaceholder')" maxlength="60" @keyup.enter="doSearch">
          <template #prepend><q-icon name="search" /></template>
        </q-input>
      </div>
      <q-list>
        <q-item v-for="n in nav" :key="n.name" v-close-popup clickable :to="{ name: n.name }" :exact="n.exact" active-class="text-primary" @click="drawer = false">
          <q-item-section avatar><q-icon :name="n.icon" /></q-item-section>
          <q-item-section>{{ t(n.label) }}</q-item-section>
        </q-item>
        <q-separator class="q-my-sm" />
        <q-item clickable :to="{ name: 'cart' }" @click="drawer = false">
          <q-item-section avatar><q-icon name="shopping_bag" /></q-item-section>
          <q-item-section>{{ t('cart.title') }}</q-item-section>
          <q-item-section v-if="cart.count" side><q-badge color="primary" rounded>{{ formatNumber(cart.count) }}</q-badge></q-item-section>
        </q-item>
        <q-item v-if="auth.user" clickable :to="{ name: 'account-profile' }" @click="drawer = false">
          <q-item-section avatar><q-icon name="person" /></q-item-section>
          <q-item-section>{{ t('account.title') }}</q-item-section>
        </q-item>
        <q-item v-if="auth.isAdmin" clickable :to="{ name: 'admin' }" @click="drawer = false">
          <q-item-section avatar><q-icon name="admin_panel_settings" /></q-item-section>
          <q-item-section>{{ t('nav.admin') }}</q-item-section>
        </q-item>
      </q-list>
    </q-drawer>

    <q-page-container>
      <router-view #default="{ Component }">
        <component :is="Component" />
      </router-view>
    </q-page-container>

    <q-footer class="public-footer">
      <div class="aq-page footer-grid">
        <div>
          <BrandLogo light />
          <p class="q-mt-sm footer-text">{{ t('footer.about') }}</p>
        </div>
        <div>
          <div class="footer-title">{{ t('footer.explore') }}</div>
          <router-link v-for="n in nav" :key="n.name" :to="{ name: n.name }" class="footer-link">{{ t(n.label) }}</router-link>
        </div>
        <div>
          <div class="footer-title">{{ t('footer.service') }}</div>
          <router-link :to="{ name: 'account-orders' }" class="footer-link">{{ t('footer.trackOrder') }}</router-link>
          <span class="footer-link">{{ t('footer.shipping') }}</span>
          <span class="footer-link">{{ t('footer.returns') }}</span>
        </div>
        <div>
          <div class="footer-title">{{ t('footer.demo') }}</div>
          <p class="footer-text">{{ t('footer.demoNote') }}</p>
        </div>
      </div>
      <div class="footer-bottom text-center">© {{ year }} {{ t('app.name') }} · {{ t('footer.rights') }}</div>
    </q-footer>
  </q-layout>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue';
import { useQuasar } from 'quasar';
import { useI18n } from 'vue-i18n';
import { useRouter } from 'vue-router';
import BrandLogo from '@/components/common/BrandLogo.vue';
import LanguageSwitcher from '@/components/common/LanguageSwitcher.vue';
import CurrencySwitcher from '@/components/common/CurrencySwitcher.vue';
import AccountMenu from '@/components/common/AccountMenu.vue';
import { useAuthStore } from '@/stores/auth';
import { useCartStore } from '@/stores/cart';
import { formatNumber } from '@/utils/format';

const $q = useQuasar();
const { t } = useI18n();
const router = useRouter();
const auth = useAuthStore();
const cart = useCartStore();
const drawer = ref(false);
const search = ref('');
const scrolled = ref(false);
const year = new Date().getFullYear();

const nav = [
  { name: 'home', label: 'nav.home', icon: 'home', exact: true },
  { name: 'shop', label: 'nav.shop', icon: 'storefront', exact: false },
  { name: 'builder', label: 'nav.builder', icon: 'view_in_ar', exact: false },
  { name: 'gallery', label: 'nav.gallery', icon: 'collections', exact: false },
];

function doSearch(): void {
  drawer.value = false;
  void router.push({ name: 'shop', query: { q: search.value.trim().slice(0, 60) || undefined } });
}

const onScroll = (): void => {
  scrolled.value = window.scrollY > 8;
};
onMounted(() => window.addEventListener('scroll', onScroll, { passive: true }));
onBeforeUnmount(() => window.removeEventListener('scroll', onScroll));
</script>

<style scoped>
.public-header {
  background: rgba(255, 255, 255, 0.86);
  backdrop-filter: saturate(1.4) blur(14px);
  color: var(--aq-text);
  border-bottom: 1px solid transparent;
  transition:
    border-color 0.2s,
    box-shadow 0.2s;
}
.public-header.scrolled {
  border-bottom-color: var(--aq-border);
  box-shadow: 0 6px 24px rgba(11, 37, 69, 0.06);
}
.header-bar {
  max-width: 1280px;
  margin: 0 auto;
  min-height: 64px;
  gap: 4px;
}
.nav-link {
  color: var(--aq-muted);
  text-decoration: none;
  font-weight: 500;
  padding: 8px 12px;
  border-radius: 10px;
}
.nav-link:hover {
  color: var(--aq-text);
  background: #eef5f9;
}
.nav-link.active {
  color: var(--aq-turquoise);
}
.header-search {
  width: 240px;
}
.public-footer {
  position: relative;
  background: var(--aq-navy);
  color: #c9d8e6;
}
.footer-grid {
  display: grid;
  grid-template-columns: 1.4fr 1fr 1fr 1.2fr;
  gap: 28px;
  padding-top: 40px;
  padding-bottom: 24px;
}
@media (max-width: 899px) {
  .footer-grid {
    grid-template-columns: 1fr 1fr;
  }
}
@media (max-width: 520px) {
  .footer-grid {
    grid-template-columns: 1fr;
  }
}
.footer-title {
  color: #fff;
  font-weight: 600;
  margin-bottom: 10px;
}
.footer-link {
  display: block;
  color: #c9d8e6;
  text-decoration: none;
  margin-bottom: 6px;
  font-size: 0.9rem;
}
.footer-link:hover {
  color: var(--aq-aqua);
}
.footer-text {
  font-size: 0.88rem;
  line-height: 1.55;
  color: #9fb4c8;
}
.footer-bottom {
  border-top: 1px solid rgba(255, 255, 255, 0.08);
  padding: 14px;
  font-size: 0.8rem;
  color: #8ea4b9;
}
</style>
