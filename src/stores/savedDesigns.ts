import { defineStore } from 'pinia';
import { ref } from 'vue';
import type { AquariumDesign } from '@/types';
import { designRepository } from '@/services';

export const useSavedDesignsStore = defineStore('savedDesigns', () => {
  const designs = ref<AquariumDesign[]>([]);
  const loading = ref(false);

  async function refresh(): Promise<void> {
    loading.value = true;
    try {
      const list = await designRepository.list();
      designs.value = list.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    } finally {
      loading.value = false;
    }
  }

  async function save(design: AquariumDesign): Promise<void> {
    await designRepository.save(design);
    await refresh();
  }

  async function rename(id: string, name: string): Promise<void> {
    const existing = await designRepository.get(id);
    if (!existing) return;
    await designRepository.save({ ...existing, name, updatedAt: new Date().toISOString() });
    await refresh();
  }

  async function remove(id: string): Promise<void> {
    await designRepository.remove(id);
    await refresh();
  }

  return { designs, loading, refresh, save, rename, remove };
});
