import { useQuasar } from 'quasar';
import { useI18n } from 'vue-i18n';
import { useRouter } from 'vue-router';
import type { CatalogItem } from '@/types';
import { useAuthStore } from '@/stores/auth';
import { useCartStore } from '@/stores/cart';
import { useWishlistStore } from '@/stores/wishlist';
import { productName } from '@/utils/format';
import { useFeedback } from './useFeedback';

export function useShopActions() {
  const $q = useQuasar();
  const { t } = useI18n();
  const router = useRouter();
  const cart = useCartStore();
  const auth = useAuthStore();
  const wishlist = useWishlistStore();
  const { fail } = useFeedback();

  function addToCart(product: CatalogItem, quantity: number): void {
    const added = cart.addProduct(product.id, quantity);
    if (added <= 0) {
      $q.notify({ type: 'warning', icon: 'inventory_2', message: t('cart.stockLimit', { name: productName(product) }) });
      return;
    }
    $q.notify({
      type: 'positive',
      icon: 'shopping_cart',
      message: t('cart.added', { name: productName(product), n: added }),
      actions: [{ label: t('cart.view'), color: 'white', handler: () => void router.push({ name: 'cart' }) }],
    });
  }

  async function toggleWishlist(product: CatalogItem): Promise<void> {
    if (!auth.isLoggedIn) {
      $q.notify({ color: 'secondary', icon: 'login', message: t('wishlist.loginRequired') });
      await router.push({ name: 'login', query: { redirect: router.currentRoute.value.fullPath } });
      return;
    }
    try {
      const on = await wishlist.toggle(product.id);
      $q.notify({ color: 'secondary', icon: on ? 'favorite' : 'heart_broken', message: t(on ? 'wishlist.added' : 'wishlist.removed') });
    } catch (e) {
      fail(e);
    }
  }

  return { addToCart, toggleWishlist };
}
