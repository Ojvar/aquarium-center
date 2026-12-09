import { defineStore } from 'pinia';
import { computed, ref, shallowRef } from 'vue';
import type { CatalogItem, ItemCategory, TankPreset } from '@/types';
import { catalogService } from '@/services';
import { CATEGORIES } from '@/data/catalog';

export const useCatalogStore = defineStore('catalog', () => {
  const items = ref<CatalogItem[]>([]);
  const tankPresets = ref<TankPreset[]>([]);
  const loaded = ref(false);
  const thumbnails = shallowRef<ReadonlyMap<string, string>>(new Map());

  const byId = computed(() => new Map(items.value.map((i) => [i.id, i] as const)));

  const countsByCategory = computed(() => {
    const counts = Object.fromEntries(CATEGORIES.map((c) => [c.id, 0])) as Record<
      ItemCategory,
      number
    >;
    for (const item of items.value) counts[item.category] += 1;
    return counts;
  });

  async function load(): Promise<void> {
    if (loaded.value) return;
    const [catalog, presets] = await Promise.all([
      catalogService.getItems(),
      catalogService.getTankPresets(),
    ]);
    items.value = catalog;
    tankPresets.value = presets;
    loaded.value = true;
  }

  async function generateThumbnails(): Promise<void> {
    // Lazy-load the renderer so it doesn't block first paint.
    const { renderCatalogThumbnails } = await import('@/three/ThumbnailRenderer');
    thumbnails.value = await renderCatalogThumbnails(items.value);
  }

  function get(id: string): CatalogItem | undefined {
    return byId.value.get(id);
  }

  function search(query: string, category: ItemCategory | 'all'): CatalogItem[] {
    const q = query.trim().toLowerCase();
    return items.value.filter(
      (i) =>
        (category === 'all' || i.category === category) &&
        (!q ||
          i.name.toLowerCase().includes(q) ||
          i.description.toLowerCase().includes(q) ||
          (i.tags ?? []).some((t) => t.includes(q))),
    );
  }

  return {
    items,
    tankPresets,
    loaded,
    thumbnails,
    byId,
    countsByCategory,
    load,
    generateThumbnails,
    get,
    search,
  };
});
