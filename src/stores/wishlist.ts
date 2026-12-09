import { defineStore } from 'pinia';
import { ref } from 'vue';
import { useApi } from '@/services';

export const useWishlistStore = defineStore('wishlist', () => {
  const api = useApi();
  const ids = ref<string[]>([]);

  async function refresh(): Promise<void> {
    try {
      ids.value = await api.wishlist.list();
    } catch {
      ids.value = [];
    }
  }

  async function toggle(productId: string): Promise<boolean> {
    ids.value = await api.wishlist.toggle(productId);
    return ids.value.includes(productId);
  }

  function has(productId: string): boolean {
    return ids.value.includes(productId);
  }

  function reset(): void {
    ids.value = [];
  }

  return { ids, refresh, toggle, has, reset };
});
