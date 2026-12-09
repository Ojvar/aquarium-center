import { defineStore } from 'pinia';
import { computed, ref, watch } from 'vue';
import type {
  AquariumDesign,
  BackgroundConfig,
  ItemTransform,
  LightingConfig,
  PlacedItem,
  PriceLine,
  TankConfig,
  TransformMode,
  Vec3,
} from '@/types';
import {
  BACKGROUND_PRESETS,
  DEFAULT_BACKGROUND,
  DEFAULT_LIGHTING,
  DEFAULT_TANK,
  LIGHTING_PRESETS,
  WATER_PRESETS,
} from '@/data/presets';
import { THEMES } from '@/data/themes';
import { History } from '@/domain/history';
import { generateRandomDesign } from '@/domain/randomDesign';
import { placeThemeItems } from '@/domain/themeDesign';
import { essentialsCost, recommendProducts } from '@/domain/recommendations';
import { t } from '@/i18n';
import { computePriceLines, sumLines, tankLabel as tankLabelOf } from '@/utils/pricing';
import { createId } from '@/utils/id';
import { boundsFor, clampItemToTank, tankLitres } from '@/utils/tank';
import { useCatalogStore } from './catalog';
import { deepClone } from '@/utils/clone';

const GOLDEN = 0.6180339887;

function blankDesign(): AquariumDesign {
  const now = new Date().toISOString();
  return {
    id: createId('d_'),
    name: t('builder.untitled'),
    createdAt: now,
    updatedAt: now,
    tank: { ...DEFAULT_TANK },
    background: { ...DEFAULT_BACKGROUND },
    lighting: { ...DEFAULT_LIGHTING },
    items: [],
  };
}

export const useDesignStore = defineStore('design', () => {
  const catalog = useCatalogStore();
  const initial = blankDesign();

  // ── State ───────────────────────────────────────────────
  const id = ref(initial.id);
  const name = ref(initial.name);
  const createdAt = ref(initial.createdAt);
  const tank = ref<TankConfig>(initial.tank);
  const background = ref<BackgroundConfig>(initial.background);
  const lighting = ref<LightingConfig>(initial.lighting);
  const items = ref<PlacedItem[]>([]);
  /** Whether this design exists in the saved-designs repository. */
  const persisted = ref(false);

  // Editor UI state (not saved with the design)
  const selectedId = ref<string | null>(null);
  const transformMode = ref<TransformMode>('translate');
  const snap = ref(false);
  const animate = ref(true);
  let spawnCounter = 0;
  /** Ids of solid items that intersect (reported by the 3D engine). */
  const overlapIds = ref<string[]>([]);
  /** Owner of the loaded design when it came from someone else (gallery remix). */
  const sourceTitle = ref<string | null>(null);

  // ── Undo / redo ─────────────────────────────────────────
  const history = new History<string>(80);
  const canUndo = ref(false);
  const canRedo = ref(false);
  let restoring = false;
  let historyTimer: ReturnType<typeof setTimeout> | undefined;

  function snapshot(): string {
    return JSON.stringify({ tank: tank.value, background: background.value, lighting: lighting.value, items: items.value });
  }

  function syncHistoryFlags(): void {
    canUndo.value = history.canUndo;
    canRedo.value = history.canRedo;
  }

  function resetHistory(): void {
    clearTimeout(historyTimer);
    history.reset(snapshot());
    syncHistoryFlags();
  }

  function commitHistory(): void {
    clearTimeout(historyTimer);
    if (history.push(snapshot())) syncHistoryFlags();
  }

  function restore(state: string | null): void {
    if (state === null) return;
    const parsed = JSON.parse(state) as Pick<AquariumDesign, 'tank' | 'background' | 'lighting' | 'items'>;
    restoring = true;
    tank.value = parsed.tank;
    background.value = parsed.background;
    lighting.value = parsed.lighting;
    items.value = parsed.items;
    if (selectedId.value && !parsed.items.some((i) => i.id === selectedId.value)) selectedId.value = null;
    syncHistoryFlags();
  }

  function undo(): void {
    commitHistory();
    restore(history.undo());
  }

  function redo(): void {
    restore(history.redo());
  }

  watch(
    [tank, background, lighting, items],
    () => {
      if (restoring) {
        restoring = false;
        return;
      }
      clearTimeout(historyTimer);
      historyTimer = setTimeout(commitHistory, 350);
    },
    { deep: true, flush: 'sync' },
  );

  // ── Getters ─────────────────────────────────────────────
  const selectedItem = computed(() => items.value.find((i) => i.id === selectedId.value) ?? null);
  const selectedCatalog = computed(() =>
    selectedItem.value ? (catalog.get(selectedItem.value.catalogId) ?? null) : null,
  );
  const litres = computed(() => Math.round(tankLitres(tank.value)));

  const tankLabel = computed(() => tankLabelOf({ tank: tank.value }, catalog.tankPresets));

  const priceLines = computed<PriceLine[]>(() =>
    computePriceLines(
      { tank: tank.value, items: items.value },
      (cid) => catalog.get(cid),
      catalog.tankPresets,
    ),
  );

  const total = computed(() => sumLines(priceLines.value));

  const recommendations = computed(() => recommendProducts({ items: items.value }, (cid) => catalog.get(cid)));
  /** Design total + essential equipment/consumables that are not in the design yet. */
  const setupCost = computed(() => total.value + essentialsCost(recommendations.value));

  // ── Helpers ─────────────────────────────────────────────
  function clampAll(): void {
    items.value = items.value.map((item) => {
      const c = catalog.get(item.catalogId);
      return c ? clampItemToTank(item, c, tank.value) : item;
    });
  }

  /** Candidate spawn point #n for a zone (low-discrepancy sequence). */
  function candidate(n: number, placement: 'substrate' | 'water'): Vec3 {
    const b = boundsFor(tank.value, placement);
    const k1 = (n * GOLDEN) % 1;
    const k2 = (n * 0.7548776662) % 1;
    const k3 = (n * 0.569840291) % 1;
    const x = b.min.x + (b.max.x - b.min.x) * (0.12 + 0.76 * k1);
    const z = b.min.z + (b.max.z - b.min.z) * (0.2 + 0.6 * k2);
    if (placement === 'water') {
      const y = b.min.y + (b.max.y - b.min.y) * (0.3 + 0.45 * k3);
      return { x, y, z };
    }
    return { x, y: b.min.y, z };
  }

  /** Pick a free-looking spot: the candidate farthest from existing items in the same zone. */
  function spawnPosition(catalogId: string): Vec3 {
    const c = catalog.get(catalogId);
    if (!c) return { x: 0, y: 0, z: 0 };
    if (c.placement === 'top') return { x: 0, y: boundsFor(tank.value, 'top').min.y, z: 0 };
    const placement = c.placement;
    const others = items.value
      .filter((i) => catalog.get(i.catalogId)?.placement === placement)
      .map((i) => i.position);
    let best = candidate(spawnCounter + 1, placement);
    let bestScore = -Infinity;
    for (let n = 1; n <= 24; n++) {
      const p = candidate(spawnCounter + n, placement);
      const score = others.length
        ? Math.min(...others.map((o) => Math.hypot(o.x - p.x, (o.y - p.y) * 0.5, o.z - p.z)))
        : 0;
      if (score > bestScore) {
        bestScore = score;
        best = p;
      }
    }
    spawnCounter += 1;
    return best;
  }

  // ── Item actions ────────────────────────────────────────
  function addItem(catalogId: string, at?: Vec3): PlacedItem | null {
    const c = catalog.get(catalogId);
    if (!c) return null;
    const pos = at ?? spawnPosition(catalogId);
    if (at && c.placement === 'water') pos.y = boundsFor(tank.value, 'water').min.y + 10;
    const item = clampItemToTank(
      {
        id: createId('i_'),
        catalogId,
        position: pos,
        rotation: { x: 0, y: c.category === 'fish' ? (Math.random() - 0.5) * 1.2 : 0, z: 0 },
        scale: { x: 1, y: 1, z: 1 },
      },
      c,
      tank.value,
    );
    items.value.push(item);
    selectedId.value = item.id;
    return item;
  }

  function updateItem(itemId: string, patch: Partial<Omit<PlacedItem, 'id' | 'catalogId'>>): void {
    const idx = items.value.findIndex((i) => i.id === itemId);
    const current = items.value[idx];
    if (!current) return;
    items.value[idx] = { ...current, ...patch };
  }

  function updateTransform(itemId: string, t: ItemTransform): void {
    updateItem(itemId, { position: t.position, rotation: t.rotation, scale: t.scale });
  }

  function removeItem(itemId: string): void {
    items.value = items.value.filter((i) => i.id !== itemId);
    if (selectedId.value === itemId) selectedId.value = null;
  }

  function removeSelected(): void {
    if (selectedId.value) removeItem(selectedId.value);
  }

  function duplicateItem(itemId: string): void {
    const src = items.value.find((i) => i.id === itemId);
    const c = src ? catalog.get(src.catalogId) : undefined;
    if (!src || !c) return;
    const copy = clampItemToTank(
      {
        ...deepClone(src),
        id: createId('i_'),
        position: {
          ...src.position,
          x: src.position.x + c.defaultSize.x * 0.6,
          z: src.position.z + 2,
        },
      },
      c,
      tank.value,
    );
    items.value.push(copy);
    selectedId.value = copy.id;
  }

  function select(itemId: string | null): void {
    selectedId.value = itemId;
  }

  function clearItems(): void {
    items.value = [];
    selectedId.value = null;
  }

  // ── Tank / environment ─────────────────────────────────
  function setTank(patch: Partial<TankConfig>): void {
    tank.value = { ...tank.value, ...patch };
    clampAll();
  }

  function applyTankPreset(presetId: string): void {
    const p = catalog.tankPresets.find((x) => x.id === presetId);
    if (!p) return;
    setTank({ presetId: p.id, width: p.width, height: p.height, depth: p.depth });
  }

  function setTankDimension(key: 'width' | 'height' | 'depth', value: number): void {
    setTank({ [key]: value, presetId: null });
  }

  function applyBackgroundPreset(presetId: string): void {
    const p = BACKGROUND_PRESETS.find((x) => x.id === presetId);
    if (!p) return;
    background.value = {
      presetId: p.id,
      topColor: p.topColor,
      bottomColor: p.bottomColor,
      enabled: p.enabled,
    };
  }

  function setBackground(patch: Partial<BackgroundConfig>): void {
    background.value = { ...background.value, presetId: null, enabled: true, ...patch };
  }

  function applyLightingPreset(presetId: string): void {
    const p = LIGHTING_PRESETS.find((x) => x.id === presetId);
    if (!p) return;
    lighting.value = {
      ...lighting.value,
      presetId: p.id,
      color: p.color,
      intensity: p.intensity,
      ambient: p.ambient,
    };
  }

  function applyWaterPreset(presetId: string): void {
    const p = WATER_PRESETS.find((x) => x.id === presetId);
    if (!p) return;
    lighting.value = { ...lighting.value, waterPresetId: p.id, waterColor: p.color, waterOpacity: p.opacity };
  }

  function setLighting(patch: Partial<LightingConfig>): void {
    const touchesWater = 'waterColor' in patch || 'waterOpacity' in patch;
    lighting.value = {
      ...lighting.value,
      ...(touchesWater ? { waterPresetId: null } : { presetId: null }),
      ...patch,
    };
  }

  // ── Layout ──────────────────────────────────────────────
  /** One-click theme: tank style, environment and a curated layout. */
  function applyTheme(themeId: string): void {
    const theme = THEMES.find((x) => x.id === themeId);
    if (!theme) return;
    tank.value = { ...tank.value, ...theme.tank };
    applyBackgroundPreset(theme.backgroundPresetId);
    applyLightingPreset(theme.lightingPresetId);
    applyWaterPreset(theme.waterPresetId);
    items.value = placeThemeItems(theme.items, tank.value, (cid) => catalog.get(cid));
    selectedId.value = null;
  }

  /** Random but compatible layout (fresh planted or reef). */
  function randomize(rand: () => number = Math.random): void {
    const r = generateRandomDesign(catalog.buildable, rand);
    tank.value = { ...tank.value, style: r.style, substrate: r.substrate };
    applyBackgroundPreset(r.backgroundPresetId);
    applyLightingPreset(r.lightingPresetId);
    applyWaterPreset(r.waterPresetId);
    items.value = placeThemeItems(r.items, tank.value, (cid) => catalog.get(cid));
    selectedId.value = null;
  }

  /** Spread floor items evenly from back (tall) to front (short). */
  function autoArrange(): void {
    const floorItems = items.value
      .map((item) => ({ item, c: catalog.get(item.catalogId) }))
      .filter((x) => x.c?.placement === 'substrate')
      .sort(
        (a, b) =>
          (b.c?.defaultSize.y ?? 0) * b.item.scale.y - (a.c?.defaultSize.y ?? 0) * a.item.scale.y,
      );
    const b = boundsFor(tank.value, 'substrate');
    const rows = 3;
    const perRow = Math.max(1, Math.ceil(floorItems.length / rows));
    const arranged = new Map<string, Vec3>();
    floorItems.forEach(({ item }, i) => {
      const row = Math.floor(i / perRow);
      const col = i % perRow;
      const x = b.min.x + ((col + 0.5) / perRow) * (b.max.x - b.min.x);
      const z = b.min.z + ((row + 0.5) / rows) * (b.max.z - b.min.z);
      arranged.set(item.id, { x, y: b.min.y, z });
    });
    items.value = items.value.map((item) => {
      const pos = arranged.get(item.id);
      const c = catalog.get(item.catalogId);
      return pos && c ? clampItemToTank({ ...item, position: pos }, c, tank.value) : item;
    });
  }

  // ── Persistence ─────────────────────────────────────────
  function toDesign(thumbnail?: string): AquariumDesign {
    return {
      id: id.value,
      name: name.value,
      createdAt: createdAt.value,
      updatedAt: new Date().toISOString(),
      tank: { ...tank.value },
      background: { ...background.value },
      lighting: { ...lighting.value },
      items: deepClone(items.value),
      ...(thumbnail ? { thumbnail } : {}),
    };
  }

  function loadDesign(design: AquariumDesign, isPersisted = true): void {
    id.value = design.id;
    name.value = design.name;
    createdAt.value = design.createdAt;
    tank.value = { ...DEFAULT_TANK, ...design.tank };
    background.value = { ...DEFAULT_BACKGROUND, ...design.background };
    lighting.value = { ...DEFAULT_LIGHTING, ...design.lighting };
    items.value = deepClone(design.items).filter((i) => catalog.get(i.catalogId));
    selectedId.value = null;
    persisted.value = isPersisted;
    sourceTitle.value = null;
    resetHistory();
  }

  function newDesign(): void {
    loadDesign(blankDesign(), false);
  }

  function forkAsNew(newName: string): void {
    id.value = createId('d_');
    name.value = newName;
    createdAt.value = new Date().toISOString();
    persisted.value = false;
  }

  function setOverlaps(ids: string[]): void {
    overlapIds.value = ids;
  }

  resetHistory();

  return {
    id,
    name,
    createdAt,
    tank,
    background,
    lighting,
    items,
    persisted,
    selectedId,
    transformMode,
    snap,
    animate,
    overlapIds,
    sourceTitle,
    canUndo,
    canRedo,
    undo,
    redo,
    commitHistory,
    setOverlaps,
    recommendations,
    setupCost,
    applyWaterPreset,
    applyTheme,
    randomize,
    selectedItem,
    selectedCatalog,
    litres,
    tankLabel,
    priceLines,
    total,
    addItem,
    updateItem,
    updateTransform,
    removeItem,
    removeSelected,
    duplicateItem,
    select,
    clearItems,
    setTank,
    applyTankPreset,
    setTankDimension,
    applyBackgroundPreset,
    setBackground,
    applyLightingPreset,
    setLighting,
    autoArrange,
    toDesign,
    loadDesign,
    newDesign,
    forkAsNew,
  };
});
