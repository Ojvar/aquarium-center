import { defineBoot } from '#q-app';
import { Dark, Notify } from 'quasar';
import '@fontsource/inter/400.css';
import '@fontsource/inter/500.css';
import '@fontsource/inter/600.css';
import '@fontsource/inter/700.css';
import '@fontsource/vazirmatn/400.css';
import '@fontsource/vazirmatn/500.css';
import '@fontsource/vazirmatn/700.css';
import { useApi } from '@/services';
import { useAuthStore } from '@/stores/auth';
import { useCatalogStore } from '@/stores/catalog';
import { useWishlistStore } from '@/stores/wishlist';
import { useCurrencyStore } from '@/stores/currency';
import { t } from '@/i18n';

/**
 * Seeds demo data on first run, restores the session, loads the catalog and
 * installs role-based route guards.
 */
export default defineBoot(async ({ router }) => {
  const api = useApi();
  await api.init();
  const auth = useAuthStore();
  await auth.init();
  await useCurrencyStore().load();
  await useCatalogStore().load();
  if (auth.isLoggedIn) await useWishlistStore().refresh();

  router.beforeEach((to) => {
    const needsAuth = to.matched.some((r) => r.meta.requiresAuth || r.meta.requiresAdmin);
    const needsAdmin = to.matched.some((r) => r.meta.requiresAdmin);
    if (needsAuth && !auth.isLoggedIn) {
      return { name: 'login', query: { redirect: to.fullPath } };
    }
    if (needsAdmin && !auth.isAdmin) {
      Notify.create({ type: 'negative', message: t('errors.forbidden') });
      return { name: 'home' };
    }
    if ((to.name === 'login' || to.name === 'register') && auth.isLoggedIn) return { name: 'account-profile' };
    return true;
  });

  router.afterEach((to) => {
    Dark.set(to.matched.some((r) => r.meta.dark));
  });
});
