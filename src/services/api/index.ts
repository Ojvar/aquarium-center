import type { KeyValueStorage } from '../storage';
import { ApiContext, Db } from './context';
import { createAuthApi } from './auth';
import { createProductsApi } from './products';
import { createOrdersApi } from './orders';
import { createDesignsApi } from './designs';
import { createGalleryApi } from './gallery';
import { createWishlistApi } from './wishlist';
import { createSettingsApi, CURRENCY_META_KEY } from './settings';
import { seedDatabase, SEED_VERSION } from '../seed';

/**
 * The application's "backend" facade. Every call checks the session/role exactly
 * like a server would, so swapping this for HTTP calls to a real API only means
 * re-implementing these functions. NOTE: data lives in the browser's
 * localStorage — it is NOT secure and NOT shared between users/devices.
 */
/** Turns synchronous throws inside API methods into rejected promises (like a real HTTP client). */
function rejecting<T extends object>(api: T): T {
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(api as Record<string, unknown>)) {
    if (typeof value !== 'function') {
      out[key] = value;
      continue;
    }
    const fn = value as (...args: unknown[]) => unknown;
    out[key] = (...args: unknown[]): unknown => {
      try {
        return fn.apply(api, args);
      } catch (error) {
        return Promise.reject(error instanceof Error ? error : new Error(String(error)));
      }
    };
  }
  return out as T;
}

export function createApi(storage: KeyValueStorage, now?: () => Date) {
  const db = new Db(storage);
  const ctx = new ApiContext(db, now);
  return {
    auth: rejecting(createAuthApi(ctx)),
    products: rejecting(createProductsApi(ctx)),
    orders: rejecting(createOrdersApi(ctx)),
    designs: rejecting(createDesignsApi(ctx)),
    gallery: rejecting(createGalleryApi(ctx)),
    wishlist: rejecting(createWishlistApi(ctx)),
    settings: rejecting(createSettingsApi(ctx)),
    /** Seeds demo data on first run (or after a version bump). */
    async init(): Promise<void> {
      if (db.getMeta<string | null>('seedVersion', null) !== SEED_VERSION) {
        db.clearAll();
        await seedDatabase(db, ctx.now());
      }
    },
    /** Admin: restore the demo dataset. */
    async resetDemo(): Promise<void> {
      ctx.requireAdmin();
      db.storage.removeItem('aquarium:meta:' + CURRENCY_META_KEY);
      db.clearAll();
      await seedDatabase(db, ctx.now());
    },
  };
}

export type Api = ReturnType<typeof createApi>;

let instance: Api | null = null;

/** Browser singleton backed by localStorage. */
export function useApi(): Api {
  instance ??= createApi(window.localStorage);
  return instance;
}

export { ApiError, isApiError } from './errors';
export type { ApiErrorCode } from './errors';
