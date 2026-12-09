import { defineStore } from 'pinia';
import { ref } from 'vue';
import type { AquariumDesign } from '@/types';
import { useApi } from '@/services';

/** The signed-in user's saved designs (per account, via the API facade). */
export const useSavedDesignsStore = defineStore('savedDesigns', () => {
  const api = useApi();
  const designs = ref<AquariumDesign[]>([]);
  const loading = ref(false);
  const error = ref(false);

  async function refresh(): Promise<void> {
    loading.value = true;
    try {
      designs.value = await api.designs.list();
      error.value = false;
    } catch {
      designs.value = [];
      error.value = true;
    } finally {
      loading.value = false;
    }
  }

  async function save(design: AquariumDesign): Promise<AquariumDesign> {
    const saved = await api.designs.save(design);
    await refresh();
    return saved;
  }

  async function rename(id: string, name: string): Promise<void> {
    await api.designs.rename(id, name);
    await refresh();
  }

  async function duplicate(id: string, name: string): Promise<AquariumDesign> {
    const copy = await api.designs.duplicate(id, name);
    await refresh();
    return copy;
  }

  async function remove(id: string): Promise<void> {
    await api.designs.remove(id);
    await refresh();
  }

  function reset(): void {
    designs.value = [];
  }

  return { designs, loading, error, refresh, save, rename, duplicate, remove, reset };
});
