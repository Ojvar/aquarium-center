import type { LayoutTemplate, Vec3 } from '@/types';

const one: Vec3 = { x: 1, y: 1, z: 1 };
const noRot: Vec3 = { x: 0, y: 0, z: 0 };
const s = (v: number): Vec3 => ({ x: v, y: v, z: v });
const ry = (deg: number): Vec3 => ({ x: 0, y: (deg * Math.PI) / 180, z: 0 });

/**
 * Starter layouts. Positions are relative to the tank floor centre (cm) and are
 * clamped into the current tank when applied, so they work for any size.
 */
export const LAYOUT_TEMPLATES: LayoutTemplate[] = [
  {
    id: 'iwagumi',
    name: 'Iwagumi',
    description: 'Minimal stones on a lush carpet.',
    icon: 'landscape',
    items: [
      {
        catalogId: 'rock-seiryu',
        position: { x: -10, y: 0, z: -2 },
        rotation: ry(20),
        scale: s(1.5),
      },
      {
        catalogId: 'rock-seiryu',
        position: { x: 12, y: 0, z: 4 },
        rotation: ry(-35),
        scale: s(0.9),
      },
      {
        catalogId: 'rock-seiryu',
        position: { x: 24, y: 0, z: -6 },
        rotation: ry(70),
        scale: s(0.6),
      },
      {
        catalogId: 'plant-monte-carlo',
        position: { x: -22, y: 0, z: 10 },
        rotation: noRot,
        scale: one,
      },
      {
        catalogId: 'plant-monte-carlo',
        position: { x: 2, y: 0, z: 12 },
        rotation: noRot,
        scale: one,
      },
      {
        catalogId: 'plant-vallisneria',
        position: { x: -32, y: 0, z: -12 },
        rotation: noRot,
        scale: one,
      },
      {
        catalogId: 'fish-neon-tetra',
        position: { x: -5, y: 22, z: 0 },
        rotation: noRot,
        scale: one,
      },
      {
        catalogId: 'fish-neon-tetra',
        position: { x: 3, y: 25, z: 4 },
        rotation: ry(10),
        scale: one,
      },
      {
        catalogId: 'fish-neon-tetra',
        position: { x: 10, y: 20, z: -3 },
        rotation: ry(-8),
        scale: one,
      },
    ],
  },
  {
    id: 'reef',
    name: 'Coral Reef',
    description: 'Colourful corals and reef fish.',
    icon: 'spa',
    items: [
      { catalogId: 'rock-lava', position: { x: -18, y: 0, z: -8 }, rotation: noRot, scale: s(1.4) },
      {
        catalogId: 'coral-staghorn',
        position: { x: -20, y: 6, z: -8 },
        rotation: noRot,
        scale: one,
      },
      { catalogId: 'coral-brain', position: { x: 10, y: 0, z: 4 }, rotation: noRot, scale: one },
      {
        catalogId: 'coral-sea-fan',
        position: { x: 25, y: 0, z: -12 },
        rotation: ry(10),
        scale: one,
      },
      { catalogId: 'coral-anemone', position: { x: -2, y: 0, z: 8 }, rotation: noRot, scale: one },
      {
        catalogId: 'fish-clownfish',
        position: { x: 0, y: 14, z: 6 },
        rotation: ry(30),
        scale: one,
      },
      {
        catalogId: 'fish-blue-tang',
        position: { x: 15, y: 24, z: 0 },
        rotation: ry(-20),
        scale: one,
      },
      { catalogId: 'eq-led-light', position: { x: 0, y: 0, z: 0 }, rotation: noRot, scale: one },
    ],
  },
  {
    id: 'community',
    name: 'Community',
    description: 'Planted tank with decor and friendly fish.',
    icon: 'groups',
    items: [
      {
        catalogId: 'rock-driftwood',
        position: { x: -14, y: 0, z: -6 },
        rotation: ry(15),
        scale: one,
      },
      {
        catalogId: 'plant-amazon-sword',
        position: { x: -30, y: 0, z: -12 },
        rotation: noRot,
        scale: one,
      },
      { catalogId: 'plant-rotala', position: { x: 30, y: 0, z: -12 }, rotation: noRot, scale: one },
      {
        catalogId: 'plant-rotala',
        position: { x: 36, y: 0, z: -6 },
        rotation: noRot,
        scale: s(0.8),
      },
      { catalogId: 'decor-castle', position: { x: 18, y: 0, z: 2 }, rotation: ry(-20), scale: one },
      { catalogId: 'decor-chest', position: { x: -4, y: 0, z: 10 }, rotation: ry(25), scale: one },
      {
        catalogId: 'fish-angelfish',
        position: { x: -8, y: 18, z: 0 },
        rotation: ry(15),
        scale: one,
      },
      {
        catalogId: 'fish-goldfish',
        position: { x: 12, y: 26, z: 5 },
        rotation: ry(-25),
        scale: one,
      },
      { catalogId: 'eq-filter', position: { x: 40, y: 0, z: -15 }, rotation: noRot, scale: one },
      { catalogId: 'eq-heater', position: { x: -40, y: 0, z: -16 }, rotation: noRot, scale: one },
    ],
  },
];
