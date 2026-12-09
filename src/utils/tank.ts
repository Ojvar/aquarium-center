import type { CatalogItem, Vec3 } from '@/types';
import type { PlacedItem, TankConfig } from '@/types';
import { clamp } from './format';

/** Glass thickness in cm used for interior bounds. */
export const GLASS = 0.8;
/** Water fills this fraction of the tank height. */
export const WATER_FILL = 0.92;

export interface TankBounds {
  min: Vec3;
  max: Vec3;
}

export function substrateTop(tank: TankConfig): number {
  return tank.substrate === 'none' ? GLASS : GLASS + tank.substrateDepth;
}

export function waterTop(tank: TankConfig): number {
  return tank.height * WATER_FILL;
}

/** Interior volume available to an item placed in the given zone. */
export function boundsFor(tank: TankConfig, placement: CatalogItem['placement']): TankBounds {
  const hx = tank.width / 2 - GLASS;
  const hz = tank.depth / 2 - GLASS;
  if (placement === 'top') {
    return {
      min: { x: -hx, y: tank.height, z: -hz },
      max: { x: hx, y: tank.height + 30, z: hz },
    };
  }
  return {
    min: { x: -hx, y: substrateTop(tank), z: -hz },
    max: { x: hx, y: waterTop(tank), z: hz },
  };
}

/** Volume in litres (outer dimensions). */
export function tankLitres(tank: Pick<TankConfig, 'width' | 'height' | 'depth'>): number {
  return (tank.width * tank.height * tank.depth) / 1000;
}

/** Tank price: base + glass volume + substrate. */
export function tankPrice(tank: TankConfig): number {
  const litres = tankLitres(tank);
  const glass = 35 + litres * 0.85;
  const substrateLitres =
    tank.substrate === 'none' ? 0 : (tank.width * tank.depth * tank.substrateDepth) / 1000;
  const substrateRate: Record<TankConfig['substrate'], number> = {
    none: 0,
    sand: 1.2,
    gravel: 1.5,
    'black-sand': 2,
  };
  return Math.round((glass + substrateLitres * substrateRate[tank.substrate]) * 100) / 100;
}

/**
 * Approximate (rotation-agnostic) clamp used by the store, e.g. after the tank is resized.
 * The 3D engine performs an exact bounding-box clamp while dragging.
 */
export function clampItemToTank(
  item: PlacedItem,
  catalog: CatalogItem,
  tank: TankConfig,
): PlacedItem {
  const b = boundsFor(tank, catalog.placement);
  const maxW = b.max.x - b.min.x;
  const maxD = b.max.z - b.min.z;
  const maxH = catalog.placement === 'top' ? 30 : b.max.y - b.min.y;
  const size = {
    x: catalog.defaultSize.x * item.scale.x,
    y: catalog.defaultSize.y * item.scale.y,
    z: catalog.defaultSize.z * item.scale.z,
  };
  const fit = Math.min(1, maxW / size.x, maxD / size.z, maxH / size.y);
  const scale = { x: item.scale.x * fit, y: item.scale.y * fit, z: item.scale.z * fit };
  const half = (Math.max(size.x, size.z) * fit) / 2;
  const h = size.y * fit;
  const position = {
    x: clamp(item.position.x, b.min.x + half, b.max.x - half),
    y: catalog.placement === 'top' ? b.min.y : clamp(item.position.y, b.min.y, b.max.y - h),
    z: clamp(item.position.z, b.min.z + half, b.max.z - half),
  };
  // If the item is wider than the tank in one axis, centre it.
  if (b.min.x + half > b.max.x - half) position.x = 0;
  if (b.min.z + half > b.max.z - half) position.z = 0;
  return { ...item, position, scale };
}
