import type { ApiContext } from './context';

export function createWishlistApi(ctx: ApiContext) {
  const { db } = ctx;
  return {
    list(): Promise<string[]> {
      const user = ctx.requireUser();
      return Promise.resolve(db.wishlists.get(user.id)?.productIds ?? []);
    },
    toggle(productId: string): Promise<string[]> {
      const user = ctx.requireUser();
      const current = db.wishlists.get(user.id)?.productIds ?? [];
      const productIds = current.includes(productId) ? current.filter((p) => p !== productId) : [...current, productId];
      db.wishlists.put({ id: user.id, productIds });
      return Promise.resolve(productIds);
    },
  };
}
