import type { AquariumDesign, CatalogItem, PriceLine, TankPreset } from '@/types';
import { CATEGORIES } from '@/data/catalog';
import { effectivePrice, roundMoney, tankLitres, tankPrice } from '@/domain/pricing';
import { t } from '@/i18n';
import { formatNumber, productName } from './format';

export function tankName(design: Pick<AquariumDesign, 'tank'>, presets: readonly TankPreset[]): string {
  const preset = presets.find((p) => p.id === design.tank.presetId);
  return preset ? t('presets.tank.' + preset.id) : t('builder.tank.custom');
}

export function tankLabel(design: Pick<AquariumDesign, 'tank'>, presets: readonly TankPreset[]): string {
  const tk = design.tank;
  return `${tankName(design, presets)} · ${formatNumber(tk.width)}×${formatNumber(tk.height)}×${formatNumber(tk.depth)} cm`;
}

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
      label: `${tankLabel(design, presets)} (${formatNumber(tankLitres(design.tank))} L) · ${t('tankStyles.' + design.tank.style)}`,
      category: 'tank',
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
      line.total = roundMoney(line.quantity * line.unitPrice);
    } else {
      const unit = effectivePrice(c);
      grouped.set(c.id, { key: c.id, label: productName(c), category: c.category, quantity: 1, unitPrice: unit, total: unit });
    }
  }
  const order: string[] = CATEGORIES.map((c) => c.id);
  return lines.concat(
    [...grouped.values()].sort(
      (a, b) => order.indexOf(a.category) - order.indexOf(b.category) || a.label.localeCompare(b.label),
    ),
  );
}

export function sumLines(lines: readonly PriceLine[]): number {
  return roundMoney(lines.reduce((s, l) => s + l.total, 0));
}
