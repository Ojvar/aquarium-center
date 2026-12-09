/** Basic 3D vector in centimetres (scene units are cm). */
export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export type Locale = 'en' | 'fa' | 'ar' | 'de';

/** Optional translations of catalog content (English is the base field). */
export type LocalizedText = Partial<Record<Exclude<Locale, 'en'>, string>>;

export type BuilderCategory = 'rock' | 'plant' | 'coral' | 'fish' | 'decoration' | 'equipment';
export type StoreCategory = 'food' | 'care';
export type ItemCategory = BuilderCategory | StoreCategory;

export type WaterType = 'fresh' | 'salt' | 'both';

/**
 * Where an item may live inside the tank.
 * - substrate: rests on / above the sand, inside the water volume
 * - water: free-floating inside the water volume (fish)
 * - top: sits on the tank rim (lights, lids)
 */
export type PlacementZone = 'substrate' | 'water' | 'top';

/** Optional animation applied to the visual part of an item. */
export type ItemAnimation = 'none' | 'swim' | 'sway';

/**
 * A catalog product. The same record powers the store and the 3D builder:
 * `buildable` products can be placed in the tank, the others are store-only
 * (food, care…) but still use a procedural shape for their product image.
 */
export interface CatalogItem {
  id: string;
  sku: string;
  name: string;
  nameI18n?: LocalizedText | undefined;
  category: ItemCategory;
  description: string;
  descriptionI18n?: LocalizedText | undefined;
  /** List price in USD. */
  price: number;
  /** 0..90 */
  discountPercent: number;
  stock: number;
  enabled: boolean;
  buildable: boolean;
  water: WaterType;
  tags: string[];
  /** Spec key → value (keys are translated in the UI when known). */
  specs: Record<string, string>;
  /** Uploaded images (data URLs or /public paths). Empty = rendered 3D image. */
  images: string[];
  createdAt: string;
  /** Popularity score used for sorting (demo data). */
  popularity: number;

  // ── Builder / 3D properties ──
  /** Key of a procedural shape builder registered in src/three/objects/registry.ts. */
  shape: string;
  color: string;
  accentColor?: string | undefined;
  /** Bounding box size at scale 1, in cm (x = width, y = height, z = depth). */
  defaultSize: Vec3;
  placement: PlacementZone;
  animation: ItemAnimation;
  /** Optional glTF/GLB model URL — replaces the procedural shape when provided. */
  modelUrl?: string | undefined;
}

export interface CategoryMeta {
  id: ItemCategory;
  icon: string;
  builder: boolean;
}

export interface TankPreset {
  id: string;
  name: string;
  width: number;
  height: number;
  depth: number;
}
