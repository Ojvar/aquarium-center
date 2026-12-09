import type { CartTotals, CatalogItem, TankConfig } from '@/types';
import { TANK_STYLES } from '@/data/presets';

export const FREE_SHIPPING_THRESHOLD = 150;
export const SHIPPING_FLAT = 12.9;

export function roundMoney(value: number): number {
  return Math.round(value * 100) / 100;
}

/** Price after discount. */
export function effectivePrice(p: Pick<CatalogItem, 'price' | 'discountPercent'>): number {
  const pct = Math.min(Math.max(p.discountPercent, 0), 90);
  return roundMoney(p.price * (1 - pct / 100));
}

export function tankLitres(tank: Pick<TankConfig, 'width' | 'height' | 'depth'>): number {
  return (tank.width * tank.height * tank.depth) / 1000;
}

/** Tank price: base + glass volume (× style) + substrate. */
export function tankPrice(tank: TankConfig): number {
  const litres = tankLitres(tank);
  const factor = TANK_STYLES.find((s) => s.id === tank.style)?.priceFactor ?? 1;
  const glass = (35 + litres * 0.85) * factor;
  const substrateLitres = tank.substrate === 'none' ? 0 : (tank.width * tank.depth * tank.substrateDepth) / 1000;
  const substrateRate: Record<TankConfig['substrate'], number> = { none: 0, sand: 1.2, gravel: 1.5, 'black-sand': 2 };
  return roundMoney(glass + substrateLitres * substrateRate[tank.substrate]);
}

export interface PricedLine {
  listPrice: number;
  unitPrice: number;
  quantity: number;
}

export function shippingFor(subtotal: number, itemCount: number): number {
  if (itemCount === 0) return 0;
  return subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : SHIPPING_FLAT;
}

export function computeTotals(lines: readonly PricedLine[]): CartTotals {
  let subtotal = 0;
  let list = 0;
  let itemCount = 0;
  for (const l of lines) {
    subtotal += l.unitPrice * l.quantity;
    list += l.listPrice * l.quantity;
    itemCount += l.quantity;
  }
  subtotal = roundMoney(subtotal);
  const shipping = shippingFor(subtotal, itemCount);
  return {
    subtotal,
    discountTotal: roundMoney(list - subtotal),
    shipping,
    total: roundMoney(subtotal + shipping),
    itemCount,
  };
}
