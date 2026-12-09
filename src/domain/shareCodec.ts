import type { AquariumDesign } from '@/types';
import { isDesign } from '@/services/guards';

function toBase64Url(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let bin = '';
  bytes.forEach((b) => (bin += String.fromCharCode(b)));
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(code: string): string {
  const b64 = code.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((code.length + 3) % 4);
  const bin = atob(b64);
  return new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
}

const r1 = (n: number): number => Math.round(n * 10) / 10;
const r3 = (n: number): number => Math.round(n * 1000) / 1000;

/** Compact, URL-safe encoding of a design (without thumbnail/owner). */
export function encodeDesign(design: AquariumDesign): string {
  const compact: AquariumDesign = {
    ...design,
    thumbnail: undefined,
    ownerId: undefined,
    items: design.items.map((i) => ({
      ...i,
      position: { x: r1(i.position.x), y: r1(i.position.y), z: r1(i.position.z) },
      rotation: { x: r3(i.rotation.x), y: r3(i.rotation.y), z: r3(i.rotation.z) },
      scale: { x: r3(i.scale.x), y: r3(i.scale.y), z: r3(i.scale.z) },
    })),
  };
  return toBase64Url(JSON.stringify(compact));
}

export function decodeDesign(code: string): AquariumDesign | null {
  try {
    const parsed: unknown = JSON.parse(fromBase64Url(code));
    return isDesign(parsed) ? parsed : null;
  } catch {
    return null;
  }
}
