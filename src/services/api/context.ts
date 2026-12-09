import type { AquariumDesign, CatalogItem, GalleryEntry, Order, Session, StoredUser, User } from '@/types';
import type { KeyValueStorage } from '../storage';
import { Collection, readJson, writeJson } from '../storage';
import { ApiError } from './errors';

export const KEY_PREFIX = 'aquarium:';

export interface WishlistRecord {
  id: string; // user id
  productIds: string[];
}

/** All persisted collections. Replace this module with HTTP calls for a real backend. */
export class Db {
  readonly users: Collection<StoredUser>;
  readonly sessions: Collection<Session & { id: string }>;
  readonly products: Collection<CatalogItem>;
  readonly orders: Collection<Order>;
  readonly designs: Collection<AquariumDesign>;
  readonly gallery: Collection<GalleryEntry>;
  readonly wishlists: Collection<WishlistRecord>;

  constructor(readonly storage: KeyValueStorage) {
    const c = <T extends { id: string }>(name: string) => new Collection<T>(storage, KEY_PREFIX + name);
    this.users = c('users');
    this.sessions = c('sessions');
    this.products = c('products');
    this.orders = c('orders');
    this.designs = c('designs');
    this.gallery = c('gallery');
    this.wishlists = c('wishlists');
  }

  getMeta<T>(key: string, fallback: T): T {
    return readJson(this.storage, KEY_PREFIX + 'meta:' + key, fallback);
  }

  setMeta(key: string, value: unknown): void {
    writeJson(this.storage, KEY_PREFIX + 'meta:' + key, value);
  }

  clearAll(): void {
    for (const col of [this.users, this.sessions, this.products, this.orders, this.designs, this.gallery, this.wishlists]) {
      this.storage.removeItem(col.key);
    }
    this.storage.removeItem(KEY_PREFIX + 'meta:seedVersion');
  }
}

export function toPublicUser(u: StoredUser): User {
  return {
    id: u.id,
    email: u.email,
    name: u.name,
    role: u.role,
    phone: u.phone,
    address: u.address,
    createdAt: u.createdAt,
  };
}

/** Session handling + authorization checks shared by all API modules. */
export class ApiContext {
  constructor(
    readonly db: Db,
    readonly now: () => Date = () => new Date(),
  ) {}

  get token(): string | null {
    return this.db.getMeta<string | null>('sessionToken', null);
  }

  set token(value: string | null) {
    this.db.setMeta('sessionToken', value);
  }

  currentUser(): StoredUser | null {
    const token = this.token;
    if (!token) return null;
    const session = this.db.sessions.all().find((s) => s.token === token);
    if (!session || new Date(session.expiresAt) < this.now()) return null;
    return this.db.users.get(session.userId) ?? null;
  }

  requireUser(): StoredUser {
    const user = this.currentUser();
    if (!user) throw new ApiError('unauthenticated');
    return user;
  }

  requireAdmin(): StoredUser {
    const user = this.requireUser();
    if (user.role !== 'admin') throw new ApiError('forbidden');
    return user;
  }

  iso(): string {
    return this.now().toISOString();
  }
}
