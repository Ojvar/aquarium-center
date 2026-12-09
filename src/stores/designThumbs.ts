import { defineStore } from 'pinia';
import { shallowRef } from 'vue';
import type { AquariumDesign } from '@/types';
import { useCatalogStore } from './catalog';

/** Lazily rendered previews of whole designs (gallery & saved designs). */
export const useDesignThumbsStore = defineStore('designThumbs', () => {
  const catalog = useCatalogStore();
  const images = shallowRef<ReadonlyMap<string, string>>(new Map());
  const queue = new Map<string, AquariumDesign>();
  let running = false;

  function keyOf(d: AquariumDesign): string {
    return d.id + '@' + d.updatedAt;
  }

  function get(d: AquariumDesign): string | null {
    return d.thumbnail ?? images.value.get(keyOf(d)) ?? null;
  }

  function request(d: AquariumDesign): void {
    if (d.thumbnail || images.value.has(keyOf(d))) return;
    queue.set(keyOf(d), d);
    void run();
  }

  async function run(): Promise<void> {
    if (running) return;
    running = true;
    try {
      const { renderDesignThumbnails } = await import('@/three/ThumbnailRenderer');
      while (queue.size) {
        const batch = [...queue.entries()].slice(0, 3);
        for (const [k] of batch) queue.delete(k);
        const out = await renderDesignThumbnails(
          batch.map(([key, design]) => ({ key, design })),
          (id) => catalog.get(id),
        );
        if (!out.size) break;
        images.value = new Map([...images.value, ...out]);
      }
    } finally {
      running = false;
    }
  }

  return { images, get, request };
});
