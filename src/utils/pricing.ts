import type { AquariumDesign, CatalogItem, PriceLine, TankPreset } from '@/types';
import { CATEGORIES } from '@/data/catalog';
import { tankLitres, tankPrice } from './tank';

export function tankLabel(
  design: Pick<AquariumDesign, 'tank'>,
  presets: readonly TankPreset[],
): string {
  const t = design.tank;
  const preset = presets.find((p) => p.id === t.presetId);
  return `${preset?.name ?? 'Custom tank'} · ${t.width}×${t.height}×${t.depth} cm`;
}

const money = (v: number): number => Math.round(v * 100) / 100;

/** Price breakdown: one tank line + one line per catalog item (grouped by quantity). */
export function computePriceLines(
  design: Pick<AquariumDesign, 'tank' | 'items'>,
  lookup: (id: string) => CatalogItem | undefined,
  presets: readonly TankPreset[],
): PriceLine[] {
  const tPrice = tankPrice(design.tank);
  const lines: PriceLine[] = [
    {
      key: 'tank',
      label: `${tankLabel(design, presets)} (${Math.round(tankLitres(design.tank))} L)`,
      category: 'Tank',
      quantity: 1,
      unitPrice: tPrice,
      total: tPrice,
    },
  ];
  const grouped = new Map<string, PriceLine>();
  for (const item of design.items) {
    const c = lookup(item.catalogId);
    if (!c) continue;
    const line = grouped.get(c.id);
    if (line) {
      line.quantity += 1;
      line.total = money(line.quantity * line.unitPrice);
    } else {
      grouped.set(c.id, {
        key: c.id,
        label: c.name,
        category: CATEGORIES.find((k) => k.id === c.category)?.label ?? c.category,
        quantity: 1,
        unitPrice: c.price,
        total: c.price,
      });
    }
  }
  const order = CATEGORIES.map((c) => c.label);
  return lines.concat(
    [...grouped.values()].sort(
      (a, b) =>
        order.indexOf(a.category) - order.indexOf(b.category) || a.label.localeCompare(b.label),
    ),
  );
}

export function sumLines(lines: readonly PriceLine[]): number {
  return money(lines.reduce((s, l) => s + l.total, 0));
}
