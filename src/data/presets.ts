import type { BackgroundConfig, LightingConfig, TankConfig, TankPreset } from '@/types';

export const TANK_PRESETS: TankPreset[] = [
  {
    id: 'nano',
    name: 'Nano Cube',
    width: 30,
    height: 30,
    depth: 30,
    description: '27 L desktop cube',
  },
  {
    id: 'starter',
    name: 'Starter 60',
    width: 60,
    height: 36,
    depth: 30,
    description: '65 L classic',
  },
  {
    id: 'community',
    name: 'Community 90',
    width: 90,
    height: 45,
    depth: 40,
    description: '162 L family tank',
  },
  {
    id: 'reef',
    name: 'Reef 120',
    width: 120,
    height: 55,
    depth: 50,
    description: '330 L show tank',
  },
  {
    id: 'panorama',
    name: 'Panorama 150',
    width: 150,
    height: 50,
    depth: 45,
    description: '338 L wide view',
  },
];

export const SUBSTRATES: Array<{ id: TankConfig['substrate']; label: string; color: string }> = [
  { id: 'sand', label: 'White sand', color: '#e6d3a3' },
  { id: 'gravel', label: 'River gravel', color: '#9a8c7a' },
  { id: 'black-sand', label: 'Black sand', color: '#2b2b2e' },
  { id: 'none', label: 'Bare bottom', color: '#1b2733' },
];

export interface BackgroundPreset extends Omit<BackgroundConfig, 'presetId'> {
  id: string;
  name: string;
}

export const BACKGROUND_PRESETS: BackgroundPreset[] = [
  {
    id: 'deep-ocean',
    name: 'Deep Ocean',
    topColor: '#1864ab',
    bottomColor: '#061325',
    enabled: true,
  },
  {
    id: 'reef-blue',
    name: 'Reef Blue',
    topColor: '#3bc9db',
    bottomColor: '#0b7285',
    enabled: true,
  },
  { id: 'jungle', name: 'Jungle Mist', topColor: '#8ce99a', bottomColor: '#1b4332', enabled: true },
  { id: 'sunset', name: 'Sunset', topColor: '#ffa8a8', bottomColor: '#5f3dc4', enabled: true },
  { id: 'black', name: 'Midnight', topColor: '#212529', bottomColor: '#000000', enabled: true },
  { id: 'clear', name: 'Clear glass', topColor: '#ffffff', bottomColor: '#ffffff', enabled: false },
];

export interface LightingPreset extends Omit<LightingConfig, 'presetId'> {
  id: string;
  name: string;
  icon: string;
}

export const LIGHTING_PRESETS: LightingPreset[] = [
  {
    id: 'day',
    name: 'Daylight',
    icon: 'wb_sunny',
    color: '#fff4e0',
    intensity: 2.2,
    ambient: 0.9,
    waterColor: '#74c0fc',
  },
  {
    id: 'reef',
    name: 'Blue Reef',
    icon: 'water',
    color: '#74c0fc',
    intensity: 2,
    ambient: 0.6,
    waterColor: '#1c7ed6',
  },
  {
    id: 'planted',
    name: 'Planted',
    icon: 'eco',
    color: '#f4fce3',
    intensity: 2.4,
    ambient: 0.8,
    waterColor: '#96f2d7',
  },
  {
    id: 'sunset',
    name: 'Sunset',
    icon: 'wb_twilight',
    color: '#ffc078',
    intensity: 1.6,
    ambient: 0.6,
    waterColor: '#ffa94d',
  },
  {
    id: 'night',
    name: 'Moonlight',
    icon: 'nightlight',
    color: '#5c7cfa',
    intensity: 0.8,
    ambient: 0.25,
    waterColor: '#364fc7',
  },
];

export const DEFAULT_TANK: TankConfig = {
  presetId: 'community',
  width: 90,
  height: 45,
  depth: 40,
  substrate: 'sand',
  substrateDepth: 4,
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
};
