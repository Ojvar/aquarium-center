import type { CatalogItem } from '@/types';

export const LOW_STOCK_THRESHOLD = 5;

export interface StockRequest {
  productId: string | null;
  quantity: number;
}

export type StockIssueReason = 'missing' | 'disabled' | 'out_of_stock' | 'insufficient';

export interface StockIssue {
  productId: string;
  requested: number;
  available: number;
  reason: StockIssueReason;
}

/** Sum requested quantities per product (lines may repeat a product). */
export function aggregate(lines: readonly StockRequest[]): Map<string, number> {
  const map = new Map<string, number>();
  for (const l of lines) {
    if (!l.productId) continue;
    map.set(l.productId, (map.get(l.productId) ?? 0) + l.quantity);
  }
  return map;
}

export function checkStock(lines: readonly StockRequest[], lookup: (id: string) => CatalogItem | undefined): StockIssue[] {
  const issues: StockIssue[] = [];
  for (const [productId, requested] of aggregate(lines)) {
    const p = lookup(productId);
    if (!p) issues.push({ productId, requested, available: 0, reason: 'missing' });
    else if (!p.enabled) issues.push({ productId, requested, available: 0, reason: 'disabled' });
    else if (p.stock <= 0) issues.push({ productId, requested, available: 0, reason: 'out_of_stock' });
    else if (p.stock < requested) issues.push({ productId, requested, available: p.stock, reason: 'insufficient' });
  }
  return issues;
}

/** Returns a new product list with stock decremented (-1) or restored (+1). */
export function applyStock(products: readonly CatalogItem[], lines: readonly StockRequest[], direction: 1 | -1): CatalogItem[] {
  const deltas = aggregate(lines);
  return products.map((p) => {
    const q = deltas.get(p.id);
    return q ? { ...p, stock: Math.max(0, p.stock + direction * q) } : p;
  });
}

export function isLowStock(p: Pick<CatalogItem, 'stock' | 'enabled'>): boolean {
  return p.enabled && p.stock <= LOW_STOCK_THRESHOLD;
}
