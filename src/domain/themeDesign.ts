import type { AquariumTheme, CatalogItem, PlacedItem, TankConfig, ThemeItem } from '@/types';
import { boundsFor, clampItemToTank } from '@/utils/tank';
import { createId } from '@/utils/id';

/** Converts theme/random items (authored for 90×40) into clamped placed items for `tank`. */
export function placeThemeItems(
  items: readonly ThemeItem[],
  tank: TankConfig,
  lookup: (id: string) => CatalogItem | undefined,
): PlacedItem[] {
  const floor = boundsFor(tank, 'substrate').min.y;
  const sx = tank.width / 90;
  const sz = tank.depth / 40;
  const out: PlacedItem[] = [];
  for (const entry of items) {
    const c = lookup(entry.catalogId);
    if (!c || !c.buildable) continue;
    const item: PlacedItem = {
      ...entry,
      position: { ...entry.position },
      rotation: { ...entry.rotation },
      scale: { ...entry.scale },
      id: createId('i_'),
    };
    item.position = {
      x: entry.position.x * sx,
      y: c.placement === 'substrate' ? floor + entry.position.y : c.placement === 'water' ? Math.max(entry.position.y, floor + 4) : entry.position.y,
      z: entry.position.z * sz,
    };
    out.push(clampItemToTank(item, c, tank));
  }
  return out;
}

export function themeTank(theme: AquariumTheme, base: TankConfig): TankConfig {
  return { ...base, ...theme.tank };
}
