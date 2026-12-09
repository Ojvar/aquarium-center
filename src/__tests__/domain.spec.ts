import { describe, expect, it } from 'vitest';
import type { CatalogItem } from '@/types';
import { SEED_CATALOG } from '@/data/catalog';
import { DEFAULT_TANK } from '@/data/presets';
import { computeTotals, effectivePrice, FREE_SHIPPING_THRESHOLD, SHIPPING_FLAT, tankPrice } from '@/domain/pricing';
import { applyStock, checkStock } from '@/domain/inventory';
import { canTransition, customerCanCancel, isTerminal, TRANSITIONS } from '@/domain/orderStatus';
import { History } from '@/domain/history';
import { findOverlaps } from '@/domain/overlap';
import { recommendProducts, waterTypeOf } from '@/domain/recommendations';
import { decodeDesign, encodeDesign } from '@/domain/shareCodec';
import { isEmail, isStrongPassword, validateAddress } from '@/domain/validation';
import { luhnValid, validateCard } from '@/services/payment';

const product = (over: Partial<CatalogItem> = {}): CatalogItem => ({ ...SEED_CATALOG[0]!, ...over });

describe('pricing', () => {
  it('applies discounts with cent rounding', () => {
    expect(effectivePrice({ price: 22, discountPercent: 15 })).toBe(18.7);
    expect(effectivePrice({ price: 10, discountPercent: 0 })).toBe(10);
    expect(effectivePrice({ price: 10, discountPercent: 200 })).toBe(1);
  });

  it('prices tanks by volume, style and substrate', () => {
    const classic = tankPrice(DEFAULT_TANK);
    const rimless = tankPrice({ ...DEFAULT_TANK, style: 'rimless' });
    const bigger = tankPrice({ ...DEFAULT_TANK, width: 120 });
    expect(rimless).toBeGreaterThan(classic);
    expect(bigger).toBeGreaterThan(classic);
    expect(tankPrice({ ...DEFAULT_TANK, substrate: 'none' })).toBeLessThan(classic);
  });

  it('computes totals with free-shipping threshold', () => {
    const small = computeTotals([{ listPrice: 20, unitPrice: 15, quantity: 2 }]);
    expect(small).toEqual({ subtotal: 30, discountTotal: 10, shipping: SHIPPING_FLAT, total: 42.9, itemCount: 2 });
    const big = computeTotals([{ listPrice: FREE_SHIPPING_THRESHOLD, unitPrice: FREE_SHIPPING_THRESHOLD, quantity: 1 }]);
    expect(big.shipping).toBe(0);
    expect(computeTotals([]).total).toBe(0);
  });
});

describe('inventory', () => {
  const items = [product({ id: 'a', stock: 3 }), product({ id: 'b', stock: 0 }), product({ id: 'c', enabled: false })];
  const lookup = (id: string) => items.find((p) => p.id === id);

  it('aggregates quantities and reports issues', () => {
    const issues = checkStock(
      [
        { productId: 'a', quantity: 2 },
        { productId: 'a', quantity: 2 },
        { productId: 'b', quantity: 1 },
        { productId: 'c', quantity: 1 },
        { productId: 'zzz', quantity: 1 },
        { productId: null, quantity: 1 },
      ],
      lookup,
    );
    expect(issues.map((i) => [i.productId, i.reason])).toEqual([
      ['a', 'insufficient'],
      ['b', 'out_of_stock'],
      ['c', 'disabled'],
      ['zzz', 'missing'],
    ]);
  });

  it('decrements and restores stock immutably', () => {
    const after = applyStock(items, [{ productId: 'a', quantity: 2 }], -1);
    expect(after.find((p) => p.id === 'a')?.stock).toBe(1);
    expect(items[0]?.stock).toBe(3);
    expect(applyStock(after, [{ productId: 'a', quantity: 2 }], 1).find((p) => p.id === 'a')?.stock).toBe(3);
  });
});

describe('order status transitions', () => {
  it('follows Pending → Confirmed → Processing → Shipped → Delivered', () => {
    expect(canTransition('pending', 'confirmed')).toBe(true);
    expect(canTransition('confirmed', 'processing')).toBe(true);
    expect(canTransition('processing', 'shipped')).toBe(true);
    expect(canTransition('shipped', 'delivered')).toBe(true);
  });
  it('rejects skips, reversals and changes after terminal states', () => {
    expect(canTransition('pending', 'shipped')).toBe(false);
    expect(canTransition('shipped', 'pending')).toBe(false);
    expect(canTransition('shipped', 'cancelled')).toBe(false);
    expect(canTransition('delivered', 'cancelled')).toBe(false);
    expect(isTerminal('cancelled')).toBe(true);
    expect(Object.keys(TRANSITIONS)).toHaveLength(6);
    expect(customerCanCancel('pending')).toBe(true);
    expect(customerCanCancel('confirmed')).toBe(false);
  });
});

describe('undo/redo history', () => {
  it('undoes and redoes, dropping the redo stack on new changes', () => {
    const h = new History<string>(3);
    h.reset('a');
    h.push('b');
    h.push('c');
    expect(h.push('c')).toBe(false);
    expect(h.undo()).toBe('b');
    expect(h.undo()).toBe('a');
    expect(h.undo()).toBeNull();
    expect(h.redo()).toBe('b');
    h.push('x');
    expect(h.canRedo).toBe(false);
    expect(h.undo()).toBe('b');
  });
  it('is bounded', () => {
    const h = new History<number>(2);
    h.reset(0);
    [1, 2, 3, 4].forEach((n) => h.push(n));
    expect(h.size).toBe(2);
  });
});

describe('overlap detection', () => {
  it('finds overlapping boxes but ignores light contact', () => {
    const box = (id: string, x: number) => ({ id, min: { x, y: 0, z: 0 }, max: { x: x + 10, y: 10, z: 10 } });
    expect(findOverlaps([box('a', 0), box('b', 5), box('c', 9.5), box('d', 30)])).toEqual([
      ['a', 'b'],
      ['b', 'c'],
    ]);
  });
});

describe('recommendations & sharing', () => {
  const lookup = (id: string) => SEED_CATALOG.find((p) => p.id === id);
  const base = { id: 'd', name: 'n', createdAt: '', updatedAt: '', tank: DEFAULT_TANK, background: { presetId: null, topColor: '#000000', bottomColor: '#000000', enabled: true }, lighting: { presetId: null, color: '#ffffff', intensity: 1, ambient: 1, waterColor: '#ffffff', waterOpacity: 0.1, waterPresetId: null } };
  const placed = (catalogId: string) => ({ id: catalogId, catalogId, position: { x: 1.23456, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0 }, scale: { x: 1, y: 1, z: 1 } });

  it('recommends essentials for a fish tank', () => {
    const recs = recommendProducts({ items: [placed('fish-neon-tetra'), placed('plant-java-fern')] }, lookup);
    const ids = recs.map((r) => r.product.id);
    expect(ids).toEqual(expect.arrayContaining(['eq-filter', 'eq-heater', 'eq-led-light', 'care-conditioner', 'food-flakes', 'care-fertilizer']));
    expect(waterTypeOf({ items: [placed('fish-clownfish'), placed('fish-neon-tetra')] }, lookup)).toBe('mixed');
  });

  it('round-trips a design through a share code', () => {
    const design = { ...base, items: [placed('rock-seiryu')] };
    const decoded = decodeDesign(encodeDesign(design));
    expect(decoded?.items[0]?.catalogId).toBe('rock-seiryu');
    expect(decoded?.items[0]?.position.x).toBe(1.2);
    expect(decodeDesign('not-valid')).toBeNull();
  });
});

describe('validation', () => {
  it('validates inputs', () => {
    expect(isEmail('a@b.co')).toBe(true);
    expect(isEmail('nope')).toBe('validation.email');
    expect(isStrongPassword('short1')).toBe('validation.password');
    expect(isStrongPassword('longenough1')).toBe(true);
    expect(Object.keys(validateAddress({ fullName: '', phone: 'x', line1: 'a', city: 'b', postalCode: '1', country: 'c' }))).toEqual(['fullName', 'phone', 'postalCode']);
    expect(luhnValid('4242 4242 4242 4242')).toBe(true);
    expect(luhnValid('4242 4242 4242 4241')).toBe(false);
    expect(validateCard({ number: '4242424242424242', expiry: '01/20', cvc: '12', name: '' }, new Date('2026-12-01'))).toEqual({
      name: 'validation.required',
      expiry: 'validation.cardExpiry',
      cvc: 'validation.cardCvc',
    });
  });
});

describe('random design generator', () => {
  it('places solid items (rocks, decor, equipment) without overlapping footprints', async () => {
    const { generateRandomDesign } = await import('@/domain/randomDesign');
    const solid = new Set(['rock', 'decoration', 'equipment']);
    for (let seed = 1; seed <= 40; seed++) {
      let s = seed;
      const rand = (): number => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
      const design = generateRandomDesign(SEED_CATALOG, rand);
      const placed = design.items
        .map((it) => ({ it, p: SEED_CATALOG.find((p) => p.id === it.catalogId)! }))
        .filter(({ p }) => solid.has(p.category) && p.placement === 'substrate')
        .map(({ it, p }) => ({ x: it.position.x, z: it.position.z, r: (Math.hypot(p.defaultSize.x, p.defaultSize.z) * it.scale.x) / 2 }));
      for (let i = 0; i < placed.length; i++)
        for (let j = i + 1; j < placed.length; j++) {
          const a = placed[i]!;
          const b = placed[j]!;
          expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThanOrEqual(a.r + b.r);
        }
    }
  });
});
