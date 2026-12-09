import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { TransformControls } from 'three/addons/controls/TransformControls.js';
import type {
  BackgroundConfig,
  CatalogItem,
  ItemTransform,
  LightingConfig,
  PlacedItem,
  TankConfig,
  TransformMode,
  Vec3,
} from '@/types';
import { boundsFor, substrateTop } from '@/utils/tank';
import { buildTank, disposeTank, STAND_HEIGHT } from './TankBuilder';
import { createItemObject, itemSignature } from './objects/ObjectFactory';
import type { ItemObject } from './objects/ObjectFactory';
import { disposeObject } from './dispose';
import { findOverlaps, type Aabb } from '@/domain/overlap';

/** Categories treated as solid for overlap warnings (soft plants/corals and fish may intersect). */
const SOLID_CATEGORIES = new Set(['rock', 'decoration', 'equipment']);

export interface SceneCallbacks {
  /** User clicked an item (or empty space → null). */
  onSelect: (id: string | null) => void;
  /** An item transform changed inside the engine (gizmo drag or constraint). */
  onItemTransform: (id: string, transform: ItemTransform) => void;
  /** Ids of solid items whose volumes intersect (collision warning). */
  onOverlaps?: (ids: string[]) => void;
}

export interface SceneOptions {
  /** View-only mode (gallery): no selection/gizmo, slow auto-rotation. */
  readOnly?: boolean;
}

export type CatalogLookup = (catalogId: string) => CatalogItem | undefined;

const EPS = 1e-3;
const SNAP = { translate: 2, rotate: THREE.MathUtils.degToRad(15), scale: 0.1 } as const;

/**
 * Framework-agnostic 3D engine. Vue talks to it through a small imperative API
 * (setEnvironment, syncItems, select, …) and receives events via callbacks.
 */
export class SceneManager {
  readonly renderer: THREE.WebGLRenderer;
  private readonly scene = new THREE.Scene();
  private readonly camera: THREE.PerspectiveCamera;
  private readonly orbit: OrbitControls;
  private readonly gizmo: TransformControls;
  private readonly gizmoHelper: THREE.Object3D;
  private readonly itemsGroup = new THREE.Group();
  private readonly items = new Map<string, ItemObject>();
  private readonly raycaster = new THREE.Raycaster();
  private readonly resizeObserver: ResizeObserver;

  private readonly hemi: THREE.HemisphereLight;
  private readonly sun: THREE.DirectionalLight;
  private readonly fill: THREE.DirectionalLight;
  private readonly floor: THREE.Mesh;

  private tank: TankConfig | null = null;
  private tankGroup: THREE.Group | null = null;
  private tankSignature = '';
  private dimsSignature = '';
  private selectedId: string | null = null;
  private mode: TransformMode = 'translate';
  private animationsEnabled = true;
  private pointerStart: { x: number; y: number; onGizmo: boolean } | null = null;
  private suppressClick = false;
  private readonly startTime = performance.now();
  private readonly overlapHelpers = new Map<string, THREE.Box3Helper>();
  private overlapSignature = '';
  private readonly readOnly: boolean;

  constructor(
    private readonly container: HTMLElement,
    private readonly callbacks: SceneCallbacks,
    options: SceneOptions = {},
  ) {
    this.readOnly = options.readOnly ?? false;
    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.domElement.classList.add('aquarium-canvas');
    this.renderer.domElement.style.touchAction = 'none';
    container.appendChild(this.renderer.domElement);

    this.scene.background = new THREE.Color('#081420');
    this.scene.fog = new THREE.Fog('#081420', 350, 1100);

    this.camera = new THREE.PerspectiveCamera(40, 1, 1, 3000);
    this.camera.position.set(40, 60, 200);

    // Lights
    this.hemi = new THREE.HemisphereLight('#cfe8ff', '#1b2a38', 0.9);
    this.sun = new THREE.DirectionalLight('#ffffff', 2);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(1024, 1024);
    this.sun.shadow.bias = -0.0008;
    this.sun.shadow.normalBias = 0.4;
    this.fill = new THREE.DirectionalLight('#9ec5fe', 0.35);
    this.fill.position.set(-80, 60, 200);
    this.scene.add(this.hemi, this.sun, this.sun.target, this.fill);

    // Room floor
    this.floor = new THREE.Mesh(
      new THREE.CircleGeometry(900, 48),
      new THREE.MeshStandardMaterial({ color: '#0c1824', roughness: 1 }),
    );
    this.floor.rotation.x = -Math.PI / 2;
    this.floor.position.y = -STAND_HEIGHT;
    this.floor.receiveShadow = true;
    this.scene.add(this.floor, this.itemsGroup);

    // Controls
    this.orbit = new OrbitControls(this.camera, this.renderer.domElement);
    this.orbit.enableDamping = true;
    this.orbit.dampingFactor = 0.08;
    this.orbit.maxPolarAngle = Math.PI * 0.52;
    this.orbit.minDistance = 20;
    this.orbit.maxDistance = 900;
    if (this.readOnly) {
      this.orbit.autoRotate = true;
      this.orbit.autoRotateSpeed = 0.6;
    }

    this.gizmo = new TransformControls(this.camera, this.renderer.domElement);
    this.gizmo.setSize(0.9);
    this.gizmoHelper = this.gizmo.getHelper();
    this.scene.add(this.gizmoHelper);
    this.gizmo.addEventListener('dragging-changed', (event) => {
      this.orbit.enabled = !event.value;
      if (!event.value) this.suppressClick = true;
    });
    this.gizmo.addEventListener('objectChange', this.handleGizmoChange);

    const el = this.renderer.domElement;
    el.addEventListener('pointerdown', this.handlePointerDown);
    el.addEventListener('pointerup', this.handlePointerUp);

    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(container);
    this.resize();

    this.renderer.setAnimationLoop(this.tick);
  }

  // ── Public API ─────────────────────────────────────────────

  setEnvironment(tank: TankConfig, background: BackgroundConfig, lighting: LightingConfig): void {
    const sig = JSON.stringify([tank, background, lighting.waterColor, lighting.waterOpacity]);
    if (sig !== this.tankSignature) {
      this.tankSignature = sig;
      this.tank = { ...tank };
      if (this.tankGroup) disposeTank(this.tankGroup);
      this.tankGroup = buildTank(tank, background, {
        color: lighting.waterColor,
        opacity: lighting.waterOpacity,
      });
      this.scene.add(this.tankGroup);
      this.updateShadowCamera();
      const dims = `${tank.width}x${tank.height}x${tank.depth}`;
      if (dims !== this.dimsSignature) {
        this.dimsSignature = dims;
        this.frameTank();
      }
      for (const obj of this.items.values()) this.constrainAndReport(obj);
    }
    this.sun.color.set(lighting.color);
    this.sun.intensity = lighting.intensity;
    this.hemi.intensity = lighting.ambient;
    this.fill.intensity = 0.15 + lighting.ambient * 0.25;
  }

  /** Reconcile scene objects with the design's item list. */
  syncItems(items: readonly PlacedItem[], lookup: CatalogLookup): void {
    const seen = new Set<string>();
    for (const item of items) {
      const catalog = lookup(item.catalogId);
      if (!catalog) continue;
      seen.add(item.id);
      let obj = this.items.get(item.id);
      if (obj && obj.signature !== itemSignature(item, catalog)) {
        this.removeObject(obj);
        obj = undefined;
      }
      if (!obj) {
        obj = createItemObject(item, catalog);
        this.items.set(item.id, obj);
        this.itemsGroup.add(obj.root);
        if (item.id === this.selectedId) this.attach(obj);
      }
      const isDragging = this.gizmo.dragging && this.selectedId === item.id;
      if (!isDragging) {
        obj.root.position.set(item.position.x, item.position.y, item.position.z);
        obj.root.rotation.set(item.rotation.x, item.rotation.y, item.rotation.z);
        obj.root.scale.set(item.scale.x, item.scale.y, item.scale.z);
        this.constrainAndReport(obj, item);
      }
    }
    for (const obj of [...this.items.values()]) {
      if (!seen.has(obj.id)) this.removeObject(obj);
    }
    if (this.selectedId && !this.items.has(this.selectedId)) this.select(null);
    this.updateOverlaps();
  }

  /** Recompute world-space intersections between solid items and highlight them. */
  private updateOverlaps(): void {
    const boxes: Aabb[] = [];
    for (const obj of this.items.values()) {
      if (!SOLID_CATEGORIES.has(obj.catalog.category) || obj.catalog.placement !== 'substrate') continue;
      obj.root.updateMatrixWorld(true);
      const b = obj.localBox.clone().applyMatrix4(obj.root.matrixWorld);
      boxes.push({ id: obj.id, min: b.min, max: b.max });
    }
    const ids = new Set(findOverlaps(boxes).flat());
    for (const [id, helper] of this.overlapHelpers) {
      if (!ids.has(id) || !this.items.has(id)) {
        helper.removeFromParent();
        helper.dispose();
        this.overlapHelpers.delete(id);
      }
    }
    for (const id of ids) {
      const obj = this.items.get(id);
      if (!obj || this.overlapHelpers.has(id)) continue;
      const helper = new THREE.Box3Helper(obj.localBox.clone().expandByScalar(0.6), new THREE.Color('#ff6b6b'));
      helper.renderOrder = 998;
      obj.root.add(helper);
      this.overlapHelpers.set(id, helper);
    }
    const sig = [...ids].sort().join(',');
    if (sig !== this.overlapSignature) {
      this.overlapSignature = sig;
      this.callbacks.onOverlaps?.([...ids]);
    }
  }

  select(id: string | null): void {
    if (this.readOnly) return;
    if (this.selectedId === id && (id === null || this.gizmo.object)) return;
    const prev = this.selectedId ? this.items.get(this.selectedId) : undefined;
    if (prev) prev.selectionHelper.visible = false;
    this.selectedId = id;
    const obj = id ? this.items.get(id) : undefined;
    if (obj) this.attach(obj);
    else this.gizmo.detach();
  }

  setTransformMode(mode: TransformMode): void {
    this.mode = mode;
    this.gizmo.setMode(mode);
    const obj = this.selectedId ? this.items.get(this.selectedId) : undefined;
    if (obj) this.configureGizmo(obj);
  }

  setSnap(enabled: boolean): void {
    this.gizmo.setTranslationSnap(enabled ? SNAP.translate : null);
    this.gizmo.setRotationSnap(enabled ? SNAP.rotate : null);
    this.gizmo.setScaleSnap(enabled ? SNAP.scale : null);
  }

  setAnimationsEnabled(enabled: boolean): void {
    this.animationsEnabled = enabled;
  }

  /** Point on the substrate under the given client coordinates (for drag & drop). */
  pickFloorPoint(clientX: number, clientY: number): Vec3 | null {
    if (!this.tank) return null;
    this.setRayFromClient(clientX, clientY);
    const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -substrateTop(this.tank));
    const hit = this.raycaster.ray.intersectPlane(plane, new THREE.Vector3());
    if (!hit) return null;
    const b = boundsFor(this.tank, 'substrate');
    return {
      x: THREE.MathUtils.clamp(hit.x, b.min.x, b.max.x),
      y: b.min.y,
      z: THREE.MathUtils.clamp(hit.z, b.min.z, b.max.z),
    };
  }

  /** Frame the camera on the whole tank. */
  frameTank(): void {
    if (!this.tank) return;
    const { width: w, height: h, depth: d } = this.tank;
    const vFov = THREE.MathUtils.degToRad(this.camera.fov);
    const aspect = Math.max(this.camera.aspect, 0.3);
    const distV = (h * 1.7) / 2 / Math.tan(vFov / 2);
    const distH = (w * (aspect < 1 ? 1.08 : 1.25)) / 2 / (Math.tan(vFov / 2) * aspect);
    const dist = Math.max(distV, distH) + d / 2;
    this.camera.position.set(dist * 0.28, h * 0.55 + dist * 0.18, dist);
    this.orbit.target.set(0, h * 0.42, 0);
    this.orbit.update();
  }

  /** Render a small JPEG preview of the current view. */
  captureThumbnail(width = 360, height = 220): string {
    const selected = this.selectedId ? this.items.get(this.selectedId) : undefined;
    const gizmoVisible = this.gizmoHelper.visible;
    this.gizmoHelper.visible = false;
    for (const h of this.overlapHelpers.values()) h.visible = false;
    if (selected) selected.selectionHelper.visible = false;
    this.renderer.render(this.scene, this.camera);
    const out = document.createElement('canvas');
    out.width = width;
    out.height = height;
    const ctx = out.getContext('2d');
    const src = this.renderer.domElement;
    if (ctx) {
      const scale = Math.max(width / src.width, height / src.height);
      const sw = width / scale;
      const sh = height / scale;
      ctx.drawImage(src, (src.width - sw) / 2, (src.height - sh) / 2, sw, sh, 0, 0, width, height);
    }
    this.gizmoHelper.visible = gizmoVisible;
    for (const h of this.overlapHelpers.values()) h.visible = true;
    if (selected) selected.selectionHelper.visible = true;
    return out.toDataURL('image/jpeg', 0.72);
  }

  resize(): void {
    const w = Math.max(this.container.clientWidth, 1);
    const h = Math.max(this.container.clientHeight, 1);
    this.renderer.setSize(w, h);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  dispose(): void {
    this.renderer.setAnimationLoop(null);
    this.resizeObserver.disconnect();
    const el = this.renderer.domElement;
    el.removeEventListener('pointerdown', this.handlePointerDown);
    el.removeEventListener('pointerup', this.handlePointerUp);
    this.gizmo.detach();
    this.gizmo.dispose();
    this.orbit.dispose();
    for (const helper of this.overlapHelpers.values()) helper.dispose();
    this.overlapHelpers.clear();
    for (const obj of this.items.values()) obj.dispose();
    this.items.clear();
    if (this.tankGroup) disposeTank(this.tankGroup);
    disposeObject(this.floor);
    this.renderer.dispose();
    el.remove();
  }

  // ── Internals ──────────────────────────────────────────────

  private readonly tick = (): void => {
    const t = (performance.now() - this.startTime) / 1000;
    for (const obj of this.items.values()) obj.update(t, this.animationsEnabled);
    const surface = this.tankGroup?.getObjectByName('water-surface');
    if (surface && this.animationsEnabled) surface.position.y += Math.sin(t * 1.5) * 0.002;
    this.orbit.update();
    this.renderer.render(this.scene, this.camera);
  };

  private attach(obj: ItemObject): void {
    obj.selectionHelper.visible = true;
    this.gizmo.attach(obj.root);
    this.configureGizmo(obj);
  }

  private configureGizmo(obj: ItemObject): void {
    const top = obj.catalog.placement === 'top';
    this.gizmo.showY = !(top && this.mode === 'translate');
    this.gizmo.showX = true;
    this.gizmo.showZ = true;
    if (this.mode === 'rotate' && top) {
      this.gizmo.showX = false;
      this.gizmo.showZ = false;
    }
  }

  private removeObject(obj: ItemObject): void {
    if (this.gizmo.object === obj.root) this.gizmo.detach();
    obj.dispose();
    this.items.delete(obj.id);
  }

  private readTransform(obj: ItemObject): ItemTransform {
    const r = obj.root;
    return {
      position: { x: r.position.x, y: r.position.y, z: r.position.z },
      rotation: { x: r.rotation.x, y: r.rotation.y, z: r.rotation.z },
      scale: { x: r.scale.x, y: r.scale.y, z: r.scale.z },
    };
  }

  /** Keep the object fully inside the tank zone for its placement. */
  private constrain(obj: ItemObject): void {
    if (!this.tank) return;
    const b = boundsFor(this.tank, obj.catalog.placement);
    const root = obj.root;
    // Guard against zero/negative scale from the gizmo
    root.scale.set(
      Math.max(root.scale.x, 0.1),
      Math.max(root.scale.y, 0.1),
      Math.max(root.scale.z, 0.1),
    );
    root.updateMatrix();
    let box = obj.clampBox.clone().applyMatrix4(root.matrix);
    const size = box.getSize(new THREE.Vector3());
    const span = new THREE.Vector3(b.max.x - b.min.x, b.max.y - b.min.y, b.max.z - b.min.z);
    const fit = Math.min(1, span.x / size.x, span.y / size.y, span.z / size.z);
    if (fit < 1) {
      root.scale.multiplyScalar(fit * 0.999);
      root.updateMatrix();
      box = obj.clampBox.clone().applyMatrix4(root.matrix);
    }
    const offset = new THREE.Vector3();
    for (const axis of ['x', 'y', 'z'] as const) {
      if (box.min[axis] < b.min[axis]) offset[axis] = b.min[axis] - box.min[axis];
      else if (box.max[axis] > b.max[axis]) offset[axis] = b.max[axis] - box.max[axis];
    }
    if (obj.catalog.placement === 'top') offset.y = b.min.y - box.min.y;
    root.position.add(offset);
  }

  private constrainAndReport(obj: ItemObject, source?: PlacedItem): void {
    this.constrain(obj);
    const t = this.readTransform(obj);
    if (!source || !sameTransform(t, source)) this.callbacks.onItemTransform(obj.id, t);
  }

  private readonly handleGizmoChange = (): void => {
    const obj = this.selectedId ? this.items.get(this.selectedId) : undefined;
    if (!obj) return;
    this.constrain(obj);
    this.callbacks.onItemTransform(obj.id, this.readTransform(obj));
    this.updateOverlaps();
  };

  private readonly handlePointerDown = (e: PointerEvent): void => {
    this.pointerStart = { x: e.clientX, y: e.clientY, onGizmo: this.gizmo.axis !== null };
  };

  private readonly handlePointerUp = (e: PointerEvent): void => {
    const start = this.pointerStart;
    this.pointerStart = null;
    if (this.suppressClick) {
      this.suppressClick = false;
      return;
    }
    if (!start || start.onGizmo || this.readOnly) return;
    if (Math.hypot(e.clientX - start.x, e.clientY - start.y) > 6) return;
    const id = this.pickItem(e.clientX, e.clientY);
    if (id !== this.selectedId) this.callbacks.onSelect(id);
  };

  private setRayFromClient(clientX: number, clientY: number): void {
    const rect = this.renderer.domElement.getBoundingClientRect();
    const ndc = new THREE.Vector2(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -((clientY - rect.top) / rect.height) * 2 + 1,
    );
    this.raycaster.setFromCamera(ndc, this.camera);
  }

  private pickItem(clientX: number, clientY: number): string | null {
    this.setRayFromClient(clientX, clientY);
    const targets = [...this.items.values()].map((o) => o.visual);
    const hit = this.raycaster.intersectObjects(targets, true)[0];
    let node: THREE.Object3D | null = hit ? hit.object : null;
    while (node) {
      const id: unknown = node.userData.itemId;
      if (typeof id === 'string') return id;
      node = node.parent;
    }
    return null;
  }

  private updateShadowCamera(): void {
    if (!this.tank) return;
    const { width: w, height: h, depth: d } = this.tank;
    this.sun.position.set(w * 0.15, h + 160, d * 0.6);
    this.sun.target.position.set(0, 0, 0);
    const cam = this.sun.shadow.camera;
    const r = Math.max(w, d) * 0.75 + 10;
    cam.left = -r;
    cam.right = r;
    cam.top = r;
    cam.bottom = -r;
    cam.near = 10;
    cam.far = h + 400;
    cam.updateProjectionMatrix();
  }
}

function near(a: number, b: number): boolean {
  return Math.abs(a - b) < EPS;
}

function sameVec(a: Vec3, b: Vec3): boolean {
  return near(a.x, b.x) && near(a.y, b.y) && near(a.z, b.z);
}

function sameTransform(t: ItemTransform, item: PlacedItem): boolean {
  return (
    sameVec(t.position, item.position) &&
    sameVec(t.rotation, item.rotation) &&
    sameVec(t.scale, item.scale)
  );
}
