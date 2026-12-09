import * as THREE from 'three';
import type { CatalogItem, PlacedItem, Vec3 } from '@/types';
import type { BuiltShape } from './types';
import { getShapeBuilder } from './registry';
import { seededRandom } from './helpers';
import { disposeObject } from '../dispose';

/** A placed item in the scene. */
export interface ItemObject {
  id: string;
  catalog: CatalogItem;
  /** Rebuild key — when it changes, the object is recreated. */
  signature: string;
  /** User transform (position / rotation / scale multiplier). */
  root: THREE.Group;
  /** Animated wrapper around the model. Raycasts target this. */
  visual: THREE.Group;
  /** Model bounds in root space, excluding animation. */
  localBox: THREE.Box3;
  /** Bounds used for tank constraints (includes the swim range of fish). */
  clampBox: THREE.Box3;
  selectionHelper: THREE.Box3Helper;
  update(elapsed: number, animate: boolean): void;
  dispose(): void;
}

export function itemSignature(item: PlacedItem, catalog: CatalogItem): string {
  return [catalog.id, catalog.shape, catalog.modelUrl ?? '', item.color ?? ''].join('|');
}

/**
 * Scale/translate `object` so its bounds become exactly `size` (cm) with the
 * bottom-centre at the origin. Returns a wrapper group.
 */
export function normalizeToSize(object: THREE.Object3D, size: Vec3): THREE.Group {
  const wrapper = new THREE.Group();
  object.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(object);
  const raw = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());
  const sx = raw.x > 1e-6 ? size.x / raw.x : 1;
  const sy = raw.y > 1e-6 ? size.y / raw.y : 1;
  const sz = raw.z > 1e-6 ? size.z / raw.z : 1;
  const inner = new THREE.Group();
  inner.add(object);
  inner.scale.set(sx, sy, sz);
  inner.position.set(-center.x * sx, -box.min.y * sy, -center.z * sz);
  wrapper.add(inner);
  return wrapper;
}

/** Build the (normalised) procedural model for a catalog item. */
export function buildModel(
  catalog: CatalogItem,
  colorOverride?: string,
): BuiltShape & { model: THREE.Group } {
  const builder = getShapeBuilder(catalog.shape);
  const built = builder({
    color: colorOverride ?? catalog.color,
    accentColor: catalog.accentColor ?? catalog.color,
    rand: seededRandom(catalog.id),
    tags: catalog.tags ?? [],
  });
  return { ...built, model: normalizeToSize(built.object, catalog.defaultSize) };
}

// ── Optional glTF support (extension point) ───────────────────────────────
const gltfCache = new Map<string, Promise<THREE.Group>>();

async function loadGltf(url: string): Promise<THREE.Group> {
  let pending = gltfCache.get(url);
  if (!pending) {
    pending = import('three/addons/loaders/GLTFLoader.js').then(async ({ GLTFLoader }) => {
      const gltf = await new GLTFLoader().loadAsync(url);
      gltf.scene.traverse((n) => {
        n.userData.sharedResources = true;
        if (n instanceof THREE.Mesh) {
          n.castShadow = true;
          n.receiveShadow = true;
        }
      });
      return gltf.scene;
    });
    gltfCache.set(url, pending);
  }
  return (await pending).clone(true);
}

export function createItemObject(item: PlacedItem, catalog: CatalogItem): ItemObject {
  const root = new THREE.Group();
  root.name = catalog.name;
  root.userData.itemId = item.id;
  const visual = new THREE.Group();
  root.add(visual);

  let built = buildModel(catalog, item.color);
  visual.add(built.model);
  if (built.overlay) root.add(built.overlay);

  const { x, y, z } = catalog.defaultSize;
  const localBox = new THREE.Box3(
    new THREE.Vector3(-x / 2, 0, -z / 2),
    new THREE.Vector3(x / 2, y, z / 2),
  );
  const selectionHelper = new THREE.Box3Helper(
    localBox.clone().expandByScalar(0.4),
    new THREE.Color('#63e6be'),
  );
  const helperMaterial = selectionHelper.material;
  if (!Array.isArray(helperMaterial)) {
    helperMaterial.depthTest = false;
    helperMaterial.transparent = true;
  }
  selectionHelper.renderOrder = 999;
  selectionHelper.visible = false;
  root.add(selectionHelper);

  const rand = seededRandom(item.id);
  const phase = rand() * Math.PI * 2;
  const speed = 0.35 + rand() * 0.25;
  const radius = Math.max(catalog.defaultSize.x * 0.55, 3);
  const clampBox = localBox.clone();
  if (catalog.animation === 'swim') {
    clampBox.min.x -= radius;
    clampBox.max.x += radius;
    clampBox.min.z -= radius * 0.5;
    clampBox.max.z += radius * 0.5;
    clampBox.min.y -= 0.6;
    clampBox.max.y += 0.6;
  }

  let disposed = false;
  if (catalog.modelUrl) {
    loadGltf(catalog.modelUrl)
      .then((scene) => {
        if (disposed) return;
        const model = normalizeToSize(scene, catalog.defaultSize);
        disposeObject(built.model);
        visual.add(model);
        built = { object: scene, model };
      })
      .catch((err: unknown) => {
        console.warn(`[aquarium] could not load model ${catalog.modelUrl ?? ''}`, err);
      });
  }

  return {
    id: item.id,
    catalog,
    signature: itemSignature(item, catalog),
    root,
    visual,
    localBox,
    clampBox,
    selectionHelper,
    update(t, animate) {
      if (!animate) {
        visual.position.set(0, 0, 0);
        visual.rotation.set(0, 0, 0);
        return;
      }
      built.animate?.(t);
      built.animateOverlay?.(t);
      if (catalog.animation === 'swim') {
        const a = t * speed + phase;
        const dx = -Math.sin(a) * radius;
        const dz = Math.cos(a) * radius * 0.5;
        visual.position.set(
          Math.cos(a) * radius,
          Math.sin(a * 2.3) * 0.6,
          Math.sin(a) * radius * 0.5,
        );
        visual.rotation.set(0, Math.atan2(-dz, dx), Math.sin(a * 2.3) * 0.08);
      } else if (catalog.animation === 'sway') {
        visual.rotation.set(Math.sin(t * 0.9 + phase) * 0.035, 0, Math.sin(t * 1.3 + phase) * 0.05);
      }
    },
    dispose() {
      disposed = true;
      disposeObject(root);
    },
  };
}
