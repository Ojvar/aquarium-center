import type { AquariumDesign } from '@/types';
import { encodeDesign } from '@/domain/shareCodec';

/** Self-contained share link: the whole design is encoded in the URL (no server needed). */
export function shareUrl(design: AquariumDesign): string {
  const base = window.location.href.split('#')[0] ?? '';
  return `${base}#/builder?d=${encodeDesign(design)}`;
}
