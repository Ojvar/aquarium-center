import type { AquariumDesign } from './design';

export type GalleryKind = 'official' | 'community';
export type GalleryStatus = 'pending' | 'approved' | 'rejected';

export interface GalleryEntry {
  id: string;
  kind: GalleryKind;
  status: GalleryStatus;
  featured: boolean;
  title: string;
  description: string;
  design: AquariumDesign;
  authorId: string;
  authorName: string;
  /** User ids who liked the design. */
  likes: string[];
  createdAt: string;
  reviewedAt: string | null;
  reviewNote: string;
}
