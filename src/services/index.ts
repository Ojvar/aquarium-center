import type { AquariumDesign, Order } from '@/types';
import type { Repository } from './repository';
import { LocalStorageRepository } from './repository';
import { isDesign, isOrder } from './guards';
import { mockCatalogService } from './catalogService';
import type { CatalogService } from './catalogService';

const PREFIX = 'aquarium-builder:';

export const STORAGE_KEYS = {
  designs: PREFIX + 'designs',
  orders: PREFIX + 'orders',
  draft: PREFIX + 'draft',
} as const;

export const designRepository: Repository<AquariumDesign> = new LocalStorageRepository(
  STORAGE_KEYS.designs,
  isDesign,
);

export const orderRepository: Repository<Order> = new LocalStorageRepository(
  STORAGE_KEYS.orders,
  isOrder,
);

export const catalogService: CatalogService = mockCatalogService;

/** Synchronous draft autosave (the work-in-progress design). */
export const draftStorage = {
  load(): AquariumDesign | null {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.draft);
      if (!raw) return null;
      const parsed: unknown = JSON.parse(raw);
      return isDesign(parsed) ? parsed : null;
    } catch {
      return null;
    }
  },
  save(design: AquariumDesign): void {
    try {
      localStorage.setItem(STORAGE_KEYS.draft, JSON.stringify(design));
    } catch {
      // Quota exceeded or storage disabled — drafts are best-effort.
    }
  },
};

export type { Repository } from './repository';
export type { CatalogService } from './catalogService';
