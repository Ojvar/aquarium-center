import type { AquariumDesign } from '@/types';
import { createId } from '@/utils/id';
import type { ApiContext } from './context';
import { ApiError } from './errors';

export function createDesignsApi(ctx: ApiContext) {
  const { db } = ctx;
  const own = (id: string): AquariumDesign => {
    const user = ctx.requireUser();
    const d = db.designs.get(id);
    if (!d || d.ownerId !== user.id) throw new ApiError('not_found');
    return d;
  };

  return {
    list(): Promise<AquariumDesign[]> {
      const user = ctx.requireUser();
      return Promise.resolve(
        db.designs
          .all()
          .filter((d) => d.ownerId === user.id)
          .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
      );
    },

    save(design: AquariumDesign): Promise<AquariumDesign> {
      const user = ctx.requireUser();
      const existing = db.designs.get(design.id);
      if (existing && existing.ownerId !== user.id) throw new ApiError('forbidden');
      const name = design.name.trim();
      if (!name || name.length > 60) throw new ApiError('validation', { name: name ? 'validation.tooLong' : 'validation.required' });
      try {
        return Promise.resolve(db.designs.put({ ...design, name, ownerId: user.id, updatedAt: ctx.iso() }));
      } catch {
        throw new ApiError('storage_full');
      }
    },

    rename(id: string, name: string): Promise<AquariumDesign> {
      const d = own(id);
      const n = name.trim();
      if (!n || n.length > 60) throw new ApiError('validation', { name: 'validation.required' });
      return Promise.resolve(db.designs.put({ ...d, name: n, updatedAt: ctx.iso() }));
    },

    duplicate(id: string, name: string): Promise<AquariumDesign> {
      const d = own(id);
      const at = ctx.iso();
      return Promise.resolve(db.designs.put({ ...d, id: createId('d_'), name: name.trim().slice(0, 60), createdAt: at, updatedAt: at }));
    },

    remove(id: string): Promise<void> {
      own(id);
      db.designs.remove(id);
      return Promise.resolve();
    },
  };
}
