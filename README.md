# Aquarium Builder

A modern, responsive 3D aquarium designer built with **Quasar 2 (Vue 3 + TypeScript)**, **Pinia** and **Three.js**.
Pick a tank, decorate it with rocks, plants, corals, fish, decorations and equipment, arrange everything in a
real-time 3D preview, watch the price update live, save designs and submit (mock) orders.

## Quick start

```bash
npm install          # also runs `quasar prepare` (generates .quasar/ types)
npm run dev          # dev server (http://localhost:9000)
npm run typecheck    # vue-tsc --noEmit (strict, no `any`)
npm run lint         # ESLint (flat config, typescript-eslint type-checked rules)
npm run build        # production build → dist/spa
npx quasar serve dist/spa   # preview the production build
```

Requires Node 22.12+ (tested on 22 / works on 24 / 26) and npm.

## Features

- **Library** — tank models (presets) and 27 catalog items in 6 categories with search, category filters,
  live-rendered 3D thumbnails, click-to-add or **drag & drop into the tank**.
- **3D editor** — click/tap to select (raycasting), move / rotate / resize with gizmos (TransformControls),
  orbit / zoom / pan camera (OrbitControls), optional grid snapping, duplicate, delete, reset.
  Objects are always constrained inside the tank (substrate → water line; lights sit on the rim).
- **Living scene** — glass tank with trim, tinted water volume and surface, sand/gravel substrate, backdrop,
  cabinet, shadows; fish swim and wiggle their tails, plants sway, the air stone bubbles. Pause anytime.
- **Customisation** — tank dimensions (presets or sliders), substrate type & depth, background gradients
  (presets or custom colours), lighting presets (Daylight, Blue Reef, Planted, Sunset, Moonlight) + light colour,
  intensity, ambient and water tint. Per-item colour override.
- **Layout tools** — starter templates (Iwagumi, Coral Reef, Community), auto-arrange, clear.
- **Pricing** — tank priced by volume + substrate, items grouped by quantity, live total in header & summary,
  +/− quantity controls.
- **Designs** — work-in-progress draft autosaved; save / save as / open / rename / delete designs with thumbnails.
- **Orders** — review dialog with validation → mock submission stored in localStorage → confirmation with order number.
- **Responsive** — desktop: library drawer · 3D canvas · properties/summary drawer. Tablet/mobile: drawers become
  overlays, bottom navigation bar and a touch-friendly floating toolbar.
- **Keyboard** — `W` move · `E` rotate · `R` resize · `G` snap · `D` duplicate · `Del` remove · `Esc` deselect.

## Architecture

```
src/
  types/          Domain types (CatalogItem, PlacedItem, AquariumDesign, Order…)
  data/           Mock data: catalog.ts, presets.ts (tanks, backgrounds, lighting), templates.ts
  services/       Repository<T> interface + LocalStorageRepository, CatalogService, draft storage
  stores/         Pinia setup stores: catalog, design (editor state + pricing), savedDesigns, orders, ui
  three/          Framework-agnostic 3D engine
    SceneManager.ts       renderer, camera, lights, controls, picking, constraints, sync API
    TankBuilder.ts        procedural tank / water / substrate / backdrop / stand
    ThumbnailRenderer.ts  catalog thumbnails
    objects/
      registry.ts         shape-builder registry  ← extension point
      ObjectFactory.ts    builds placed items, normalises to catalog size, optional glTF loading
      shapes/*.ts         procedural builders (rocks, plants, corals, fish, decor, equipment)
  composables/    useAquariumScene (engine ↔ store binding), useSceneBridge, useDesignActions,
                  useDraftAutosave, useKeyboardShortcuts
  components/     LibraryPanel, ItemCard, AquariumViewport, TransformToolbar, SidePanel, PropertiesPanel,
                  TankSettings, LayoutTools, PriceSummary, SavedDesignsDialog, OrderDialog, ColorSwatch
  layouts/ pages/ router/
  utils/          tank bounds & pricing maths, formatting, ids, cloning
```

**Data flow:** Vue components only talk to Pinia stores. `useAquariumScene` watches the design store and calls the
`SceneManager` API (`setEnvironment`, `syncItems`, `select`, `setTransformMode`…). The engine reports user
interaction back through callbacks (`onSelect`, `onItemTransform`). The engine never imports Vue, so it can be
unit-tested or reused elsewhere. All Three.js geometries/materials/textures are disposed when objects are removed
and when the viewport unmounts; the canvas follows its container via `ResizeObserver`.

**Persistence:** stores depend on the `Repository<T>` / `CatalogService` interfaces in `src/services`. To move to a
backend, implement those interfaces with HTTP calls and swap the exports in `src/services/index.ts` — nothing else
changes.

**Units:** 1 scene unit = 1 cm. Tank origin = centre of the tank floor. `PlacedItem.position` is the item's
bottom-centre; `scale` is a multiplier of the catalog `defaultSize`.

## Adding catalog items

1. Add an entry to `src/data/catalog.ts`:

   ```ts
   {
     id: 'decor-diver',
     name: 'Treasure Diver',
     category: 'decoration',
     description: 'Classic diver figure.',
     price: 19,
     shape: 'diver',                 // key of a registered shape builder
     color: '#fab005',
     accentColor: '#495057',
     defaultSize: { x: 8, y: 14, z: 6 }, // cm at scale 1
     placement: 'substrate',         // 'substrate' | 'water' | 'top'
     animation: 'none',              // 'none' | 'swim' | 'sway'
     // modelUrl: 'models/diver.glb', // optional real model (public/models/…)
   }
   ```

2. Either reuse an existing `shape` (see `src/three/objects/registry.ts`) or register a new procedural builder:

   ```ts
   // src/three/objects/shapes/diver.ts
   export const diver: ShapeBuilder = ({ color, accentColor, rand }) => ({ object: /* THREE.Object3D */ });
   // registry.ts
   registerShape('diver', diver);
   ```

   Builders can create geometry at any size — the factory normalises it to `defaultSize` with the
   bottom-centre at the origin (fish face +X). Return `animate(t)` for part animation and `overlay` for
   effects that should not be normalised (e.g. bubbles).

3. **Real 3D models:** set `modelUrl` to a glTF/GLB file (e.g. put it in `public/models/`). The procedural shape is
   shown while the model loads, then replaced and normalised to `defaultSize`. `GLTFLoader` is lazy-loaded.

## Notes & limitations (MVP)

- Pricing, catalog and orders are mock data; orders and designs live in this browser's localStorage.
- Item constraints use oriented bounding boxes (no object-to-object collision).
- No undo/redo yet; the draft is autosaved continuously.
