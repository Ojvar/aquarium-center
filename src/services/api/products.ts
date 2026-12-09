import type { CatalogItem } from '@/types';
import { createId } from '@/utils/id';
import type { ApiContext } from './context';
import { ApiError } from './errors';

export const MAX_IMAGE_BYTES = 450_000;
export const MAX_IMAGES = 6;

const HEX = /^#[0-9a-f]{6}$/i;

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 40);
}

export function validateProduct(p: CatalogItem, existing: readonly CatalogItem[]): Record<string, string> {
  const e: Record<string, string> = {};
  if (!p.name.trim()) e.name = 'validation.required';
  else if (p.name.length > 80) e.name = 'validation.tooLong';
  if (!p.sku.trim()) e.sku = 'validation.required';
  else if (existing.some((o) => o.id !== p.id && o.sku.toLowerCase() === p.sku.trim().toLowerCase())) e.sku = 'validation.skuTaken';
  if (!(p.price >= 0 && p.price <= 100000)) e.price = 'validation.range';
  if (!(Number.isInteger(p.discountPercent) && p.discountPercent >= 0 && p.discountPercent <= 90)) e.discountPercent = 'validation.range';
  if (!(Number.isInteger(p.stock) && p.stock >= 0 && p.stock <= 100000)) e.stock = 'validation.integer';
  if (p.description.length > 600) e.description = 'validation.tooLong';
  if (!HEX.test(p.color)) e.color = 'validation.color';
  if (p.accentColor && !HEX.test(p.accentColor)) e.accentColor = 'validation.color';
  for (const axis of ['x', 'y', 'z'] as const) {
    const v = p.defaultSize[axis];
    if (!(v > 0 && v <= 300)) e['defaultSize.' + axis] = 'validation.range';
  }
  if (!p.shape.trim()) e.shape = 'validation.required';
  if (p.modelUrl && !/^(https?:\/\/|\/|models\/)[^\s]+\.(glb|gltf)$/i.test(p.modelUrl)) e.modelUrl = 'validation.modelUrl';
  if (p.images.length > MAX_IMAGES) e.images = 'validation.tooManyImages';
  if (p.images.some((img) => img.length > MAX_IMAGE_BYTES * 1.37)) e.images = 'validation.imageTooLarge';
  if (p.tags.some((t) => !/^[\p{L}\p{N}-]{1,24}$/u.test(t))) e.tags = 'validation.tag';
  return e;
}

export interface TagInfo {
  tag: string;
  count: number;
}

export function createProductsApi(ctx: ApiContext) {
  const { db } = ctx;

  return {
    /** Public catalog: enabled products only. */
    list(): Promise<CatalogItem[]> {
      return Promise.resolve(db.products.all().filter((p) => p.enabled));
    },

    get(id: string): Promise<CatalogItem> {
      const p = db.products.get(id);
      const isAdmin = ctx.currentUser()?.role === 'admin';
      if (!p || (!p.enabled && !isAdmin)) throw new ApiError('not_found');
      return Promise.resolve(p);
    },

    // ── Admin ──
    listAll(): Promise<CatalogItem[]> {
      ctx.requireAdmin();
      return Promise.resolve(db.products.all());
    },

    save(input: CatalogItem): Promise<CatalogItem> {
      ctx.requireAdmin();
      const all = db.products.all();
      const isNew = !input.id || !all.some((p) => p.id === input.id);
      let id = input.id || slugify(input.name) || createId('p_');
      if (isNew && all.some((p) => p.id === id)) id = id + '-' + createId().slice(0, 4);
      const product: CatalogItem = {
        ...input,
        id,
        name: input.name.trim(),
        sku: input.sku.trim().toUpperCase(),
        tags: [...new Set(input.tags.map((t) => t.trim().toLowerCase()).filter(Boolean))],
        createdAt: input.createdAt || ctx.iso(),
      };
      const errors = validateProduct(product, all);
      if (Object.keys(errors).length) throw new ApiError('validation', errors);
      try {
        return Promise.resolve(db.products.put(product));
      } catch {
        throw new ApiError('storage_full');
      }
    },

    remove(id: string): Promise<void> {
      ctx.requireAdmin();
      if (!db.products.get(id)) throw new ApiError('not_found');
      db.products.remove(id);
      return Promise.resolve();
    },

    setEnabled(id: string, enabled: boolean): Promise<CatalogItem> {
      ctx.requireAdmin();
      const p = db.products.get(id);
      if (!p) throw new ApiError('not_found');
      return Promise.resolve(db.products.put({ ...p, enabled }));
    },

    setStock(id: string, stock: number): Promise<CatalogItem> {
      ctx.requireAdmin();
      const p = db.products.get(id);
      if (!p) throw new ApiError('not_found');
      if (!(Number.isInteger(stock) && stock >= 0)) throw new ApiError('validation', { stock: 'validation.integer' });
      return Promise.resolve(db.products.put({ ...p, stock }));
    },

    tags(): Promise<TagInfo[]> {
      ctx.requireAdmin();
      const counts = new Map<string, number>();
      for (const p of db.products.all()) for (const t of p.tags) counts.set(t, (counts.get(t) ?? 0) + 1);
      return Promise.resolve([...counts].map(([tag, count]) => ({ tag, count })).sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag)));
    },

    renameTag(from: string, to: string): Promise<void> {
      ctx.requireAdmin();
      const next = to.trim().toLowerCase();
      if (!/^[\p{L}\p{N}-]{1,24}$/u.test(next)) throw new ApiError('validation', { tag: 'validation.tag' });
      db.products.replace(
        db.products.all().map((p) => (p.tags.includes(from) ? { ...p, tags: [...new Set(p.tags.map((t) => (t === from ? next : t)))] } : p)),
      );
      return Promise.resolve();
    },

    deleteTag(tag: string): Promise<void> {
      ctx.requireAdmin();
      db.products.replace(db.products.all().map((p) => (p.tags.includes(tag) ? { ...p, tags: p.tags.filter((t) => t !== tag) } : p)));
      return Promise.resolve();
    },
  };
}
