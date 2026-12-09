import { defineStore } from 'pinia';
import { computed, ref, shallowRef } from 'vue';
import type { CatalogItem, ItemCategory, TankPreset } from '@/types';
import { useApi } from '@/services';
import { CATEGORIES } from '@/data/catalog';
import { TANK_PRESETS } from '@/data/presets';
import { productDescription, productName } from '@/utils/format';

/** Key that changes whenever a product's procedural look changes. */
export function lookSignature(p: CatalogItem): string {
  return [p.id, p.shape, p.color, p.accentColor ?? '', p.defaultSize.x, p.defaultSize.y, p.defaultSize.z].join('|');
}

export type SortKey = 'popular' | 'newest' | 'priceAsc' | 'priceDesc' | 'name';

export interface ProductQuery {
  text?: string;
  category?: ItemCategory | 'all';
  water?: 'fresh' | 'salt' | 'all';
  inStockOnly?: boolean;
  onSale?: boolean;
  tag?: string | null;
  minPrice?: number | null;
  maxPrice?: number | null;
  sort?: SortKey;
}

/**
 * The single shared catalog (shop + builder). Enabled products come from the API;
 * product images are rendered from the same procedural 3D models the builder uses,
 * unless the admin uploaded photos.
 */
export const useCatalogStore = defineStore('catalog', () => {
  const api = useApi();
  const items = ref<CatalogItem[]>([]);
  const tankPresets = ref<TankPreset[]>(TANK_PRESETS);
  const loaded = ref(false);
  const error = ref(false);
  const thumbnails = shallowRef<ReadonlyMap<string, string>>(new Map());
  let rendering: Promise<void> | null = null;

  const byId = computed(() => new Map(items.value.map((i) => [i.id, i] as const)));
  const buildable = computed(() => items.value.filter((i) => i.buildable));

  const countsByCategory = computed(() => {
    const counts = Object.fromEntries(CATEGORIES.map((c) => [c.id, 0])) as Record<ItemCategory, number>;
    for (const item of items.value) counts[item.category] += 1;
    return counts;
  });

  const allTags = computed(() => [...new Set(items.value.flatMap((i) => i.tags))].sort());

  async function load(force = false): Promise<void> {
    if (loaded.value && !force) return;
    try {
      items.value = await api.products.list();
      loaded.value = true;
      error.value = false;
    } catch {
      error.value = true;
    }
  }

  /** Render any missing product shots (progressively, in small batches). */
  function ensureThumbnails(): Promise<void> {
    rendering ??= (async () => {
      try {
        const { renderCatalogThumbnails } = await import('@/three/ThumbnailRenderer');
        for (;;) {
          const missing = items.value.filter((p) => !thumbnails.value.has(lookSignature(p))).slice(0, 6);
          if (!missing.length) break;
          const rendered = await renderCatalogThumbnails(missing, 256);
          if (!rendered.size) break;
          const next = new Map(thumbnails.value);
          for (const p of missing) {
            const url = rendered.get(p.id);
            if (url) next.set(lookSignature(p), url);
          }
          thumbnails.value = next;
        }
      } finally {
        rendering = null;
      }
    })();
    return rendering;
  }

  /** Render a single (possibly unsaved, admin-edited) product shot. */
  async function renderPreview(p: CatalogItem): Promise<string | null> {
    const { renderCatalogThumbnails } = await import('@/three/ThumbnailRenderer');
    const map = await renderCatalogThumbnails([p], 256);
    return map.get(p.id) ?? null;
  }

  function get(id: string): CatalogItem | undefined {
    return byId.value.get(id);
  }

  /** Uploaded photo first, then the rendered product shot. */
  function imageOf(p: CatalogItem): string | null {
    return p.images[0] ?? thumbnails.value.get(lookSignature(p)) ?? null;
  }

  function renderedImageOf(p: CatalogItem): string | null {
    return thumbnails.value.get(lookSignature(p)) ?? null;
  }

  function query(q: ProductQuery, source: readonly CatalogItem[] = items.value): CatalogItem[] {
    const text = (q.text ?? '').trim().toLowerCase();
    const res = source.filter((i) => {
      if (q.category && q.category !== 'all' && i.category !== q.category) return false;
      if (q.water && q.water !== 'all' && i.water !== q.water && i.water !== 'both') return false;
      if (q.inStockOnly && i.stock <= 0) return false;
      if (q.onSale && i.discountPercent <= 0) return false;
      if (q.tag && !i.tags.includes(q.tag)) return false;
      const price = i.price * (1 - i.discountPercent / 100);
      if (q.minPrice != null && price < q.minPrice) return false;
      if (q.maxPrice != null && price > q.maxPrice) return false;
      if (!text) return true;
      return [i.name, productName(i), i.description, productDescription(i), i.sku, ...i.tags].some((s) =>
        s.toLowerCase().includes(text),
      );
    });
    const eff = (i: CatalogItem) => i.price * (1 - i.discountPercent / 100);
    switch (q.sort ?? 'popular') {
      case 'newest':
        return res.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      case 'priceAsc':
        return res.sort((a, b) => eff(a) - eff(b));
      case 'priceDesc':
        return res.sort((a, b) => eff(b) - eff(a));
      case 'name':
        return res.sort((a, b) => productName(a).localeCompare(productName(b)));
      default:
        return res.sort((a, b) => b.popularity - a.popularity);
    }
  }

  /** Builder library search (buildable items only). */
  function search(text: string, category: ItemCategory | 'all'): CatalogItem[] {
    return query({ text, category }, buildable.value);
  }

  return {
    items,
    tankPresets,
    loaded,
    error,
    thumbnails,
    byId,
    buildable,
    countsByCategory,
    allTags,
    load,
    ensureThumbnails,
    renderPreview,
    get,
    imageOf,
    renderedImageOf,
    query,
    search,
  };
});
