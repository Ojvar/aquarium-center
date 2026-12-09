/** Basic 3D vector in centimetres (scene units are cm). */
export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export type ItemCategory = 'rock' | 'plant' | 'coral' | 'fish' | 'decoration' | 'equipment';

/**
 * Where an item may live inside the tank.
 * - substrate: rests on / above the sand, inside the water volume
 * - water: free-floating inside the water volume (fish)
 * - top: sits on the tank rim (lights, lids)
 */
export type PlacementZone = 'substrate' | 'water' | 'top';

/** Optional animation applied to the visual part of an item. */
export type ItemAnimation = 'none' | 'swim' | 'sway';

export interface CatalogItem {
  id: string;
  name: string;
  category: ItemCategory;
  description: string;
  /** Unit price in USD. */
  price: number;
  /**
   * Key of a procedural shape builder registered in src/three/objects/registry.ts.
   * Used when no `modelUrl` is set (or while the model is loading).
   */
  shape: string;
  /** Main colour (hex). */
  color: string;
  /** Secondary colour (hex) used by some shapes (stripes, trims, leaves…). */
  accentColor?: string;
  /** Bounding box size at scale 1, in cm (x = width, y = height, z = depth). */
  defaultSize: Vec3;
  placement: PlacementZone;
  animation: ItemAnimation;
  /** Optional glTF/GLB model URL — replaces the procedural shape when provided. */
  modelUrl?: string;
  tags?: string[];
}

export interface CategoryMeta {
  id: ItemCategory;
  label: string;
  icon: string;
}

export interface TankPreset {
  id: string;
  name: string;
  width: number;
  height: number;
  depth: number;
  description: string;
}
