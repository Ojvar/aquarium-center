import { useI18n } from 'vue-i18n';
import { useRouter } from 'vue-router';
import type { GalleryEntry } from '@/types';
import { useApi } from '@/services';
import { useAuthStore } from '@/stores/auth';
import { useFeedback } from './useFeedback';

export function useGalleryActions() {
  const api = useApi();
  const auth = useAuthStore();
  const router = useRouter();
  const { t } = useI18n();
  const { fail, info } = useFeedback();

  function liked(e: GalleryEntry): boolean {
    return !!auth.user && e.likes.includes(auth.user.id);
  }

  async function toggleLike(e: GalleryEntry): Promise<GalleryEntry | null> {
    if (!auth.isLoggedIn) {
      info(t('gallery.loginToLike'));
      await router.push({ name: 'login', query: { redirect: router.currentRoute.value.fullPath } });
      return null;
    }
    try {
      return await api.gallery.toggleLike(e.id);
    } catch (err) {
      fail(err);
      return null;
    }
  }

  function openInBuilder(e: GalleryEntry, remix = false): void {
    void router.push({ name: 'builder', query: { gallery: e.id, ...(remix ? { remix: '1' } : {}) } });
  }

  return { liked, toggleLike, openInBuilder };
}
