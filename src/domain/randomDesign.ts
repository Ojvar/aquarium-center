import type { CatalogItem, ThemeItem, Vec3 } from '@/types';
import { BACKGROUND_PRESETS, LIGHTING_PRESETS, SUBSTRATES, TANK_STYLES, WATER_PRESETS } from '@/data/presets';

export interface RandomDesign {
  items: ThemeItem[];
  backgroundPresetId: string;
  lightingPresetId: string;
  waterPresetId: string;
  substrate: (typeof SUBSTRATES)[number]['id'];
  style: (typeof TANK_STYLES)[number]['id'];
}

function pick<T>(list: readonly T[], rand: () => number): T {
  const v = list[Math.floor(rand() * list.length)];
  if (v === undefined) throw new Error('empty list');
  return v;
}

/** Generates a compatible random layout (freshwater planted or reef) for a 90×40 footprint. */
export function generateRandomDesign(products: readonly CatalogItem[], rand: () => number = Math.random): RandomDesign {
  const salt = rand() < 0.3;
  const ok = (p: CatalogItem): boolean => p.buildable && p.enabled && (p.water === 'both' || p.water === (salt ? 'salt' : 'fresh'));
  const of = (cat: CatalogItem['category']): CatalogItem[] => products.filter((p) => p.category === cat && ok(p));
  const items: ThemeItem[] = [];
  const add = (p: CatalogItem, x: number, z: number, y = 0, scale = 1): void => {
    const s: Vec3 = { x: scale, y: scale, z: scale };
    items.push({ catalogId: p.id, position: { x, y, z }, rotation: { x: 0, y: (rand() - 0.5) * 1.6, z: 0 }, scale: s });
  };
  const span = (from: number, to: number): number => from + (to - from) * rand();

  // Solid items (rocks, decorations, equipment) get a footprint so they never overlap.
  const solids: Array<{ x: number; z: number; r: number }> = [];
  const footprint = (p: CatalogItem, scale: number): number => (Math.hypot(p.defaultSize.x, p.defaultSize.z) * scale) / 2;
  const fits = (x: number, z: number, r: number): boolean => solids.every((s) => Math.hypot(s.x - x, s.z - z) >= s.r + r + 1);
  const placeSolid = (p: CatalogItem, xr: [number, number], zr: [number, number], scale = 1): void => {
    const r = footprint(p, scale);
    for (let attempt = 0; attempt < 30; attempt++) {
      const x = span(xr[0], xr[1]);
      const z = span(zr[0], zr[1]);
      if (fits(x, z, r)) {
        solids.push({ x, z, r });
        add(p, x, z, 0, scale);
        return;
      }
    }
  };
  const reserve = (p: CatalogItem, x: number, z: number): void => {
    solids.push({ x, z, r: footprint(p, 1) });
    add(p, x, z);
  };

  const eq = (id: string): CatalogItem | undefined => products.find((p) => p.id === id && p.enabled);
  const filter = eq('eq-filter');
  if (filter) reserve(filter, 40, -15);
  const heater = eq('eq-heater');
  if (heater) reserve(heater, -40, -16);
  const light = eq('eq-led-light');
  if (light) add(light, 0, 0);

  const rocks = of('rock');
  for (let i = 0, n = 2 + Math.floor(rand() * 2); i < n && rocks.length; i++)
    placeSolid(pick(rocks, rand), [-30, 30], [-10, 4], 0.8 + rand() * 0.6);

  const greens = salt ? of('coral') : of('plant');
  for (let i = 0, n = 4 + Math.floor(rand() * 4); i < n && greens.length; i++) {
    const back = i % 2 === 0;
    add(pick(greens, rand), span(-38, 38), back ? span(-14, -8) : span(4, 13));
  }

  const decor = of('decoration');
  if (decor.length && rand() < 0.5) placeSolid(pick(decor, rand), [-25, 25], [-6, 6]);

  const fish = of('fish').filter((p) => !p.tags.includes('solo'));
  const species = Array.from({ length: 1 + Math.floor(rand() * 2) }, () => (fish.length ? pick(fish, rand) : null)).filter(
    (p): p is CatalogItem => p !== null,
  );
  for (const sp of species) {
    const school = sp.tags.includes('schooling') ? 5 : 2;
    for (let i = 0; i < school; i++) add(sp, span(-30, 30), span(-8, 8), span(14, 26));
  }

  return {
    items,
    backgroundPresetId: pick(BACKGROUND_PRESETS.filter((b) => b.enabled), rand).id,
    lightingPresetId: salt ? 'reef' : pick(LIGHTING_PRESETS.filter((l) => l.id !== 'reef'), rand).id,
    waterPresetId: salt ? 'reef' : pick(WATER_PRESETS.filter((w) => w.id !== 'reef'), rand).id,
    substrate: pick(SUBSTRATES.filter((s) => s.id !== 'none'), rand).id,
    style: pick(TANK_STYLES, rand).id,
  };
}
