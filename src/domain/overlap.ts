import type { Vec3 } from '@/types';

export interface Aabb {
  id: string;
  min: Vec3;
  max: Vec3;
}

/**
 * Pairs of boxes whose intersection exceeds `tolerance` cm on every axis
 * (small contacts — e.g. a plant tucked against a rock — are allowed).
 */
export function findOverlaps(boxes: readonly Aabb[], tolerance = 1): Array<[string, string]> {
  const pairs: Array<[string, string]> = [];
  for (let i = 0; i < boxes.length; i++) {
    const a = boxes[i];
    if (!a) continue;
    for (let j = i + 1; j < boxes.length; j++) {
      const b = boxes[j];
      if (!b) continue;
      const ox = Math.min(a.max.x, b.max.x) - Math.max(a.min.x, b.min.x);
      const oy = Math.min(a.max.y, b.max.y) - Math.max(a.min.y, b.min.y);
      const oz = Math.min(a.max.z, b.max.z) - Math.max(a.min.z, b.min.z);
      if (ox > tolerance && oy > tolerance && oz > tolerance) pairs.push([a.id, b.id]);
    }
  }
  return pairs;
}
