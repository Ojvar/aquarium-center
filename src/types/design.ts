import type { Vec3 } from './catalog';

export type SubstrateType = 'sand' | 'gravel' | 'black-sand' | 'none';
export type TankStyle = 'classic' | 'rimless' | 'oak' | 'white';

export interface TankConfig {
  presetId: string | null;
  /** Outer dimensions in cm. */
  width: number;
  height: number;
  depth: number;
  substrate: SubstrateType;
  /** Substrate depth in cm. */
  substrateDepth: number;
  style: TankStyle;
}

export interface BackgroundConfig {
  presetId: string | null;
  topColor: string;
  bottomColor: string;
  enabled: boolean;
}

export interface LightingConfig {
  presetId: string | null;
  color: string;
  /** Main light intensity, 0..3.5 */
  intensity: number;
  /** Ambient fill, 0..2 */
  ambient: number;
  /** Water tint colour. */
  waterColor: string;
  /** Water tint strength 0.03..0.4 */
  waterOpacity: number;
  waterPresetId: string | null;
}

export interface PlacedItem {
  id: string;
  catalogId: string;
  /** Bottom-centre of the object, in cm, tank-local (origin = tank floor centre). */
  position: Vec3;
  /** Euler rotation in radians (XYZ). */
  rotation: Vec3;
  /** Scale multiplier relative to the catalog default size. */
  scale: Vec3;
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
  thumbnail?: string | undefined;
  ownerId?: string | undefined;
}

export type TransformMode = 'translate' | 'rotate' | 'scale';

export interface ItemTransform {
  position: Vec3;
  rotation: Vec3;
  scale: Vec3;
}

export type ThemeItem = Omit<PlacedItem, 'id'>;

export interface AquariumTheme {
  id: 'nature' | 'dutch' | 'reef' | 'minimal' | 'jungle';
  icon: string;
  tank: Partial<TankConfig>;
  backgroundPresetId: string;
  lightingPresetId: string;
  waterPresetId: string;
  items: ThemeItem[];
}
