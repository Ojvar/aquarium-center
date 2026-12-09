import type { AquariumDesign, GalleryEntry, GalleryKind, GalleryStatus } from '@/types';
import { createId } from '@/utils/id';
import type { ApiContext } from './context';
import { ApiError } from './errors';

export interface SubmitInput {
  design: AquariumDesign;
  title: string;
  description: string;
}

function validate(input: { title: string; description: string }): void {
  const errors: Record<string, string> = {};
  const t = input.title.trim();
  if (t.length < 3) errors.title = 'validation.minLength3';
  else if (t.length > 80) errors.title = 'validation.tooLong';
  if (input.description.length > 500) errors.description = 'validation.tooLong';
  if (Object.keys(errors).length) throw new ApiError('validation', errors);
}

const byRank = (a: GalleryEntry, b: GalleryEntry): number =>
  Number(b.featured) - Number(a.featured) || b.likes.length - a.likes.length || b.createdAt.localeCompare(a.createdAt);

export function createGalleryApi(ctx: ApiContext) {
  const { db } = ctx;
  const find = (id: string): GalleryEntry => {
    const e = db.gallery.get(id);
    if (!e) throw new ApiError('not_found');
    return e;
  };

  return {
    listPublic(kind?: GalleryKind): Promise<GalleryEntry[]> {
      return Promise.resolve(
        db.gallery
          .all()
          .filter((e) => e.status === 'approved' && (!kind || e.kind === kind))
          .sort(byRank),
      );
    },

    get(id: string): Promise<GalleryEntry> {
      const e = find(id);
      const user = ctx.currentUser();
      if (e.status !== 'approved' && user?.role !== 'admin' && user?.id !== e.authorId) throw new ApiError('not_found');
      return Promise.resolve(e);
    },

    submit(input: SubmitInput): Promise<GalleryEntry> {
      const user = ctx.requireUser();
      validate(input);
      if (!input.design.items.length) throw new ApiError('validation', { design: 'validation.emptyDesign' });
      const entry: GalleryEntry = {
        id: createId('g_'),
        kind: 'community',
        status: 'pending',
        featured: false,
        title: input.title.trim(),
        description: input.description.trim(),
        design: { ...input.design, id: createId('d_'), ownerId: user.id },
        authorId: user.id,
        authorName: user.name,
        likes: [],
        createdAt: ctx.iso(),
        reviewedAt: null,
        reviewNote: '',
      };
      try {
        return Promise.resolve(db.gallery.put(entry));
      } catch {
        throw new ApiError('storage_full');
      }
    },

    mine(): Promise<GalleryEntry[]> {
      const user = ctx.requireUser();
      return Promise.resolve(
        db.gallery
          .all()
          .filter((e) => e.authorId === user.id)
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
      );
    },

    toggleLike(id: string): Promise<GalleryEntry> {
      const user = ctx.requireUser();
      const e = find(id);
      if (e.status !== 'approved') throw new ApiError('not_found');
      const likes = e.likes.includes(user.id) ? e.likes.filter((u) => u !== user.id) : [...e.likes, user.id];
      return Promise.resolve(db.gallery.put({ ...e, likes }));
    },

    // ── Admin ──
    listAll(status?: GalleryStatus): Promise<GalleryEntry[]> {
      ctx.requireAdmin();
      return Promise.resolve(
        db.gallery
          .all()
          .filter((e) => !status || e.status === status)
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
      );
    },

    review(id: string, decision: 'approved' | 'rejected', note = ''): Promise<GalleryEntry> {
      ctx.requireAdmin();
      const e = find(id);
      if (note.length > 300) throw new ApiError('validation', { note: 'validation.tooLong' });
      return Promise.resolve(
        db.gallery.put({ ...e, status: decision, reviewedAt: ctx.iso(), reviewNote: note.trim(), featured: decision === 'approved' && e.featured }),
      );
    },

    setFeatured(id: string, featured: boolean): Promise<GalleryEntry> {
      ctx.requireAdmin();
      const e = find(id);
      if (featured && e.status !== 'approved') throw new ApiError('conflict');
      return Promise.resolve(db.gallery.put({ ...e, featured }));
    },

    publishOfficial(input: SubmitInput): Promise<GalleryEntry> {
      const admin = ctx.requireAdmin();
      validate(input);
      const at = ctx.iso();
      return Promise.resolve(
        db.gallery.put({
          id: createId('g_'),
          kind: 'official',
          status: 'approved',
          featured: false,
          title: input.title.trim(),
          description: input.description.trim(),
          design: { ...input.design, id: createId('d_'), ownerId: admin.id },
          authorId: admin.id,
          authorName: admin.name,
          likes: [],
          createdAt: at,
          reviewedAt: at,
          reviewNote: '',
        }),
      );
    },

    update(id: string, patch: { title: string; description: string }): Promise<GalleryEntry> {
      ctx.requireAdmin();
      validate(patch);
      const e = find(id);
      return Promise.resolve(db.gallery.put({ ...e, title: patch.title.trim(), description: patch.description.trim() }));
    },

    remove(id: string): Promise<void> {
      const user = ctx.requireUser();
      const e = find(id);
      if (user.role !== 'admin' && !(e.authorId === user.id && e.status !== 'approved')) throw new ApiError('forbidden');
      db.gallery.remove(id);
      return Promise.resolve();
    },
  };
}
