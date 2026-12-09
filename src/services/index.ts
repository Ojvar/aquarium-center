import type { AquariumDesign } from '@/types';
import { isDesign } from './guards';

export { useApi, createApi, ApiError, isApiError } from './api';
export type { Api, ApiErrorCode } from './api';

const DRAFT_KEY = 'aquarium:draft';

/** Synchronous draft autosave (the work-in-progress design, per browser). */
export const draftStorage = {
  load(): AquariumDesign | null {
    try {
      const raw = localStorage.getItem(DRAFT_KEY);
      if (!raw) return null;
      const parsed: unknown = JSON.parse(raw);
      return isDesign(parsed) ? parsed : null;
    } catch {
      return null;
    }
  },
  save(design: AquariumDesign): void {
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify({ ...design, thumbnail: undefined }));
    } catch {
      // Quota exceeded or storage disabled — drafts are best-effort.
    }
  },
};
