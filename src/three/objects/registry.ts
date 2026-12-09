import type { ShapeBuilder } from './types';
import { driftwood, rock, stonePile } from './shapes/rocks';
import { carpet, grass, leafyPlant, mossBall, stemPlant } from './shapes/plants';
import { anemone, brainCoral, branchCoral, fanCoral } from './shapes/corals';
import { angelfish, fish } from './shapes/fish';
import { castle, chest, ruins, shipwreck } from './shapes/decor';
import { airStone, filter, heater, ledLight, thermometer } from './shapes/equipment';
import { bag, bottle, jar, kitBox, net } from './shapes/products';

/**
 * Procedural shape registry — the extension point for new catalog items.
 * Register a builder under a key and reference that key in CatalogItem.shape.
 */
const registry = new Map<string, ShapeBuilder>(
  Object.entries({
    rock,
    'stone-pile': stonePile,
    driftwood,
    'leafy-plant': leafyPlant,
    'stem-plant': stemPlant,
    carpet,
    grass,
    'moss-ball': mossBall,
    'branch-coral': branchCoral,
    'brain-coral': brainCoral,
    'fan-coral': fanCoral,
    anemone,
    fish,
    angelfish,
    castle,
    chest,
    shipwreck,
    ruins,
    filter,
    heater,
    'led-light': ledLight,
    'air-stone': airStone,
    thermometer,
    jar,
    bottle,
    'kit-box': kitBox,
    bag,
    net,
  }),
);

export function registerShape(key: string, builder: ShapeBuilder): void {
  registry.set(key, builder);
}

export function getShapeBuilder(key: string): ShapeBuilder {
  return registry.get(key) ?? rock;
}

export function hasShape(key: string): boolean {
  return registry.has(key);
}

/** Registered shape keys (admin product editor). */
export function shapeKeys(): string[] {
  return [...registry.keys()].sort();
}
