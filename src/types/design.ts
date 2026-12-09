import type { Vec3 } from './catalog';

export type SubstrateType = 'sand' | 'gravel' | 'black-sand' | 'none';

export interface TankConfig {
  presetId: string | null;
  /** Outer dimensions in cm. */
  width: number;
  height: number;
  depth: number;
  substrate: SubstrateType;
  /** Substrate depth in cm. */
  substrateDepth: number;
}

export interface BackgroundConfig {
  presetId: string | null;
  /** Gradient on the tank back panel; `null` = clear glass. */
  topColor: string;
  bottomColor: string;
  enabled: boolean;
}

export interface LightingConfig {
  presetId: string | null;
  color: string;
  /** Main light intensity, 0..3 */
  intensity: number;
  /** Ambient fill, 0..2 */
  ambient: number;
  /** Water tint colour. */
  waterColor: string;
}

export interface PlacedItem {
  /** Unique instance id inside the design. */
  id: string;
  catalogId: string;
  /** Bottom-centre of the object, in cm, tank-local (origin = tank floor centre). */
  position: Vec3;
  /** Euler rotation in radians (XYZ). */
  rotation: Vec3;
  /** Scale multiplier relative to the catalog default size. */
  scale: Vec3;
  /** Optional colour override. */
  color?: string | undefined;
}

export interface AquariumDesign {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
  tank: TankConfig;
  background: BackgroundConfig;
  lighting: LightingConfig;
  items: PlacedItem[];
  /** Small JPEG data URL preview. */
  thumbnail?: string;
}

export type TransformMode = 'translate' | 'rotate' | 'scale';

export interface ItemTransform {
  position: Vec3;
  rotation: Vec3;
  scale: Vec3;
}

export interface LayoutTemplate {
  id: string;
  name: string;
  description: string;
  icon: string;
  items: Array<Omit<PlacedItem, 'id'>>;
}
