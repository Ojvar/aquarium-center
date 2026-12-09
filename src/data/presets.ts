import type { BackgroundConfig, LightingConfig, TankConfig, TankPreset, TankStyle } from '@/types';

/** Names/descriptions of presets are translated via i18n keys (e.g. `presets.tank.nano`). */
export const TANK_PRESETS: TankPreset[] = [
  { id: 'nano', name: 'Nano Cube', width: 30, height: 30, depth: 30 },
  { id: 'starter', name: 'Starter 60', width: 60, height: 36, depth: 30 },
  { id: 'community', name: 'Community 90', width: 90, height: 45, depth: 40 },
  { id: 'reef', name: 'Reef 120', width: 120, height: 55, depth: 50 },
  { id: 'panorama', name: 'Panorama 150', width: 150, height: 50, depth: 45 },
];

export interface TankStyleMeta {
  id: TankStyle;
  /** Trim colour (null = rimless). */
  trim: string | null;
  cabinet: string;
  door: string;
  /** Price multiplier for glass + cabinet. */
  priceFactor: number;
  glassTint: string;
}

export const TANK_STYLES: TankStyleMeta[] = [
  { id: 'classic', trim: '#111418', cabinet: '#1f2933', door: '#2b3a48', priceFactor: 1, glassTint: '#d0f0ff' },
  { id: 'rimless', trim: null, cabinet: '#e9ecef', door: '#f8f9fa', priceFactor: 1.25, glassTint: '#f1fbff' },
  { id: 'oak', trim: '#8a5a32', cabinet: '#9c6b3f', door: '#b07a49', priceFactor: 1.35, glassTint: '#e8f6ff' },
  { id: 'white', trim: '#f1f3f5', cabinet: '#f8f9fa', door: '#e9ecef', priceFactor: 1.15, glassTint: '#e3f6ff' },
];

export const SUBSTRATES: Array<{ id: TankConfig['substrate']; color: string }> = [
  { id: 'sand', color: '#e6d3a3' },
  { id: 'gravel', color: '#9a8c7a' },
  { id: 'black-sand', color: '#2b2b2e' },
  { id: 'none', color: '#1b2733' },
];

export interface BackgroundPreset extends Omit<BackgroundConfig, 'presetId'> {
  id: string;
}

export const BACKGROUND_PRESETS: BackgroundPreset[] = [
  { id: 'deep-ocean', topColor: '#1864ab', bottomColor: '#061325', enabled: true },
  { id: 'reef-blue', topColor: '#3bc9db', bottomColor: '#0b7285', enabled: true },
  { id: 'jungle', topColor: '#8ce99a', bottomColor: '#1b4332', enabled: true },
  { id: 'sunset', topColor: '#ffa8a8', bottomColor: '#5f3dc4', enabled: true },
  { id: 'black', topColor: '#212529', bottomColor: '#000000', enabled: true },
  { id: 'white', topColor: '#ffffff', bottomColor: '#dee2e6', enabled: true },
  { id: 'clear', topColor: '#ffffff', bottomColor: '#ffffff', enabled: false },
];

export interface LightingPreset {
  id: string;
  icon: string;
  color: string;
  intensity: number;
  ambient: number;
}

export const LIGHTING_PRESETS: LightingPreset[] = [
  { id: 'day', icon: 'wb_sunny', color: '#fff4e0', intensity: 2.2, ambient: 0.9 },
  { id: 'reef', icon: 'water', color: '#74c0fc', intensity: 2, ambient: 0.6 },
  { id: 'planted', icon: 'eco', color: '#f4fce3', intensity: 2.4, ambient: 0.8 },
  { id: 'sunset', icon: 'wb_twilight', color: '#ffc078', intensity: 1.6, ambient: 0.6 },
  { id: 'night', icon: 'nightlight', color: '#5c7cfa', intensity: 0.8, ambient: 0.25 },
];

export interface WaterPreset {
  id: string;
  icon: string;
  color: string;
  opacity: number;
}

export const WATER_PRESETS: WaterPreset[] = [
  { id: 'clear', icon: 'water_drop', color: '#a5d8ff', opacity: 0.08 },
  { id: 'tropical', icon: 'waves', color: '#74c0fc', opacity: 0.14 },
  { id: 'reef', icon: 'scuba_diving', color: '#1c7ed6', opacity: 0.18 },
  { id: 'green', icon: 'grass', color: '#96f2d7', opacity: 0.16 },
  { id: 'blackwater', icon: 'local_cafe', color: '#e8590c', opacity: 0.2 },
];

export const DEFAULT_TANK: TankConfig = {
  presetId: 'community',
  width: 90,
  height: 45,
  depth: 40,
  substrate: 'sand',
  substrateDepth: 4,
  style: 'classic',
};

export const DEFAULT_BACKGROUND: BackgroundConfig = {
  presetId: 'deep-ocean',
  topColor: '#1864ab',
  bottomColor: '#061325',
  enabled: true,
};

export const DEFAULT_LIGHTING: LightingConfig = {
  presetId: 'day',
  color: '#fff4e0',
  intensity: 2.2,
  ambient: 0.9,
  waterColor: '#74c0fc',
  waterOpacity: 0.14,
  waterPresetId: 'tropical',
};
