import type { Object3D } from 'three';

/** Inputs given to a procedural shape builder. */
export interface ShapeContext {
  color: string;
  accentColor: string;
  /** Deterministic RNG in [0, 1) seeded from the catalog id. */
  rand: () => number;
  tags: readonly string[];
}

/** What a shape builder returns. */
export interface BuiltShape {
  /**
   * The model. Any size/orientation is fine — it is normalised to the catalog
   * item's `defaultSize` (bottom-centre at origin, +X = forward for fish).
   */
  object: Object3D;
  /** Optional per-frame animation of parts of the model (e.g. tail wiggle). */
  animate?: (elapsed: number) => void;
  /** Optional extra objects in centimetres that are NOT normalised (e.g. bubbles). */
  overlay?: Object3D;
  /** Animation for the overlay. */
  animateOverlay?: (elapsed: number) => void;
}

export type ShapeBuilder = (ctx: ShapeContext) => BuiltShape;
