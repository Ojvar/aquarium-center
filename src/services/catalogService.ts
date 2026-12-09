import type { CatalogItem, TankPreset } from '@/types';
import { CATALOG } from '@/data/catalog';
import { TANK_PRESETS } from '@/data/presets';

/** Source of catalog data — mock today, REST/GraphQL tomorrow. */
export interface CatalogService {
  getItems(): Promise<CatalogItem[]>;
  getTankPresets(): Promise<TankPreset[]>;
}

export const mockCatalogService: CatalogService = {
  getItems: () => Promise.resolve(structuredClone(CATALOG)),
  getTankPresets: () => Promise.resolve(structuredClone(TANK_PRESETS)),
};
