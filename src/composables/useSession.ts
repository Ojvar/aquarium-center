import { useI18n } from 'vue-i18n';
import { useRouter } from 'vue-router';
import { useAuthStore } from '@/stores/auth';
import { useWishlistStore } from '@/stores/wishlist';
import { useSavedDesignsStore } from '@/stores/savedDesigns';
import { useFeedback } from './useFeedback';

export function useSession() {
  const auth = useAuthStore();
  const wishlist = useWishlistStore();
  const saved = useSavedDesignsStore();
  const router = useRouter();
  const { t } = useI18n();
  const { info } = useFeedback();

  async function afterLogin(redirect?: unknown): Promise<void> {
    await wishlist.refresh();
    const target = typeof redirect === 'string' && redirect.startsWith('/') ? redirect : auth.isAdmin ? '/admin' : '/account';
    await router.replace(target);
  }

  async function logout(): Promise<void> {
    await auth.logout();
    wishlist.reset();
    saved.reset();
    info(t('auth.loggedOut'));
    const meta = router.currentRoute.value.matched;
    if (meta.some((r) => r.meta.requiresAuth || r.meta.requiresAdmin)) await router.replace({ name: 'home' });
  }

  return { afterLogin, logout };
}
