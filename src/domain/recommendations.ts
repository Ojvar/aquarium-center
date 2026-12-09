import type { AquariumDesign, CatalogItem } from '@/types';
import { effectivePrice } from './pricing';

export type RecommendationReason =
  | 'filter'
  | 'heater'
  | 'light'
  | 'food'
  | 'conditioner'
  | 'bacteria'
  | 'testKit'
  | 'fertilizer'
  | 'salt';

export interface Recommendation {
  product: CatalogItem;
  reason: RecommendationReason;
  essential: boolean;
}

type Lookup = (id: string) => CatalogItem | undefined;

function usedProducts(design: Pick<AquariumDesign, 'items'>, lookup: Lookup): CatalogItem[] {
  return design.items.map((i) => lookup(i.catalogId)).filter((p): p is CatalogItem => !!p);
}

export function waterTypeOf(design: Pick<AquariumDesign, 'items'>, lookup: Lookup): 'fresh' | 'salt' | 'mixed' | 'none' {
  const used = usedProducts(design, lookup);
  const fresh = used.some((p) => p.water === 'fresh');
  const salt = used.some((p) => p.water === 'salt');
  if (fresh && salt) return 'mixed';
  if (salt) return 'salt';
  if (fresh) return 'fresh';
  return 'none';
}

/** Compatible products the design is missing (essentials first). */
export function recommendProducts(
  design: Pick<AquariumDesign, 'items'>,
  lookup: Lookup,
): Recommendation[] {
  const used = usedProducts(design, lookup);
  const has = (pred: (p: CatalogItem) => boolean): boolean => used.some(pred);
  const water = waterTypeOf(design, lookup);
  const hasFish = has((p) => p.category === 'fish');
  const tropical = has((p) => p.category === 'fish' && !p.tags.includes('coldwater')) || has((p) => p.category === 'coral');
  const out: Recommendation[] = [];
  const add = (id: string, reason: RecommendationReason, essential: boolean): void => {
    const p = lookup(id);
    if (p && p.enabled && p.stock > 0 && !out.some((r) => r.product.id === id)) out.push({ product: p, reason, essential });
  };
  if (used.length === 0) return out;
  if (!has((p) => p.shape === 'filter')) add('eq-filter', 'filter', true);
  if (tropical && !has((p) => p.shape === 'heater')) add('eq-heater', 'heater', true);
  if (!has((p) => p.placement === 'top')) add('eq-led-light', 'light', true);
  add('care-conditioner', 'conditioner', true);
  if (water === 'salt' || water === 'mixed') add('care-reef-salt', 'salt', true);
  if (hasFish) add(water === 'salt' ? 'food-marine' : 'food-flakes', 'food', true);
  if (hasFish) add('care-bacteria', 'bacteria', false);
  if (hasFish || has((p) => p.category === 'coral')) add('care-test-kit', 'testKit', false);
  if (has((p) => p.category === 'plant')) add('care-fertilizer', 'fertilizer', false);
  return out;
}

/** Essentials the customer will need on top of the design itself. */
export function essentialsCost(recs: readonly Recommendation[]): number {
  return Math.round(recs.filter((r) => r.essential).reduce((s, r) => s + effectivePrice(r.product), 0) * 100) / 100;
}
