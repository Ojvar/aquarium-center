import { defineStore } from 'pinia';
import { computed, ref, watch } from 'vue';
import type { AquariumDesign, CartLine, CartTotals, CatalogItem, TankConfig } from '@/types';
import { computeTotals, effectivePrice, tankPrice } from '@/domain/pricing';
import { checkStock, type StockIssue } from '@/domain/inventory';
import { createId } from '@/utils/id';
import { isRecord } from '@/services/guards';
import { useCatalogStore } from './catalog';

const KEY = 'aquarium:cart';
export const MAX_QTY = 99;

export interface CartView {
  line: CartLine;
  product: CatalogItem | null;
  listPrice: number;
  unitPrice: number;
  total: number;
  available: number | null;
}

function loadLines(): CartLine[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (l): l is CartLine =>
        isRecord(l) &&
        typeof l.id === 'string' &&
        typeof l.quantity === 'number' &&
        ((l.kind === 'product' && typeof l.productId === 'string') || (l.kind === 'tank' && isRecord(l.tank))),
    );
  } catch {
    return [];
  }
}

export const useCartStore = defineStore('cart', () => {
  const catalog = useCatalogStore();
  const lines = ref<CartLine[]>(loadLines());

  watch(lines, (v) => localStorage.setItem(KEY, JSON.stringify(v)), { deep: true });

  const views = computed<CartView[]>(() =>
    lines.value.map((line) => {
      if (line.kind === 'tank') {
        const price = tankPrice(line.tank);
        return { line, product: null, listPrice: price, unitPrice: price, total: price * line.quantity, available: null };
      }
      const product = catalog.get(line.productId) ?? null;
      const unit = product ? effectivePrice(product) : 0;
      return {
        line,
        product,
        listPrice: product?.price ?? 0,
        unitPrice: unit,
        total: Math.round(unit * line.quantity * 100) / 100,
        available: product?.stock ?? 0,
      };
    }),
  );

  const totals = computed<CartTotals>(() =>
    computeTotals(views.value.filter((v) => v.line.kind === 'tank' || v.product).map((v) => ({ ...v, quantity: v.line.quantity }))),
  );

  const count = computed(() => lines.value.reduce((s, l) => s + l.quantity, 0));

  const issues = computed<StockIssue[]>(() =>
    checkStock(
      lines.value.flatMap((l) => (l.kind === 'product' ? [{ productId: l.productId, quantity: l.quantity }] : [])),
      (id) => catalog.get(id),
    ),
  );

  function quantityOf(productId: string): number {
    return lines.value.reduce((s, l) => s + (l.kind === 'product' && l.productId === productId ? l.quantity : 0), 0);
  }

  /** Adds a product; returns the quantity actually added (bounded by stock). */
  function addProduct(productId: string, quantity = 1): number {
    const product = catalog.get(productId);
    if (!product || product.stock <= 0) return 0;
    const existing = lines.value.find((l) => l.kind === 'product' && l.productId === productId);
    const current = existing?.quantity ?? 0;
    const next = Math.min(current + quantity, product.stock, MAX_QTY);
    const added = next - current;
    if (added <= 0) return 0;
    if (existing) existing.quantity = next;
    else lines.value.push({ id: createId('c_'), kind: 'product', productId, quantity: next });
    return added;
  }

  function addTank(tank: TankConfig): void {
    lines.value.push({ id: createId('c_'), kind: 'tank', tank: { ...tank }, quantity: 1 });
  }

  /** Adds the tank plus every item of a design; returns products that could not be fully added. */
  function addDesign(design: Pick<AquariumDesign, 'tank' | 'items'>, includeTank = true): string[] {
    if (includeTank) addTank(design.tank);
    const counts = new Map<string, number>();
    for (const item of design.items) counts.set(item.catalogId, (counts.get(item.catalogId) ?? 0) + 1);
    const short: string[] = [];
    for (const [id, qty] of counts) if (addProduct(id, qty) < qty) short.push(id);
    return short;
  }

  function setQuantity(lineId: string, quantity: number): void {
    const line = lines.value.find((l) => l.id === lineId);
    if (!line) return;
    const max = line.kind === 'product' ? Math.min(catalog.get(line.productId)?.stock ?? MAX_QTY, MAX_QTY) : 5;
    const q = Math.max(1, Math.min(Math.floor(quantity) || 1, Math.max(max, 1)));
    line.quantity = q;
  }

  function remove(lineId: string): void {
    lines.value = lines.value.filter((l) => l.id !== lineId);
  }

  function clear(): void {
    lines.value = [];
  }

  return { lines, views, totals, count, issues, quantityOf, addProduct, addTank, addDesign, setQuantity, remove, clear };
});
