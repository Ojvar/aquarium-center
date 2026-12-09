import * as THREE from 'three';
import type { AquariumDesign, CatalogItem } from '@/types';
import { buildModel, createItemObject } from './objects/ObjectFactory';
import { buildTank, STAND_HEIGHT } from './TankBuilder';
import { disposeObject } from './dispose';

const nextFrame = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 0));

function createRenderer(width: number, height: number, alpha: boolean): THREE.WebGLRenderer | null {
  try {
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha, preserveDrawingBuffer: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(1);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    return renderer;
  } catch {
    return null;
  }
}

function release(renderer: THREE.WebGLRenderer): void {
  renderer.dispose();
  renderer.forceContextLoss();
}

/**
 * Renders "studio" product shots (transparent PNG, soft key/rim light and a
 * contact shadow) of catalog items with one short-lived WebGL context.
 * Returns an id → data-URL map; the shop places them on a light backdrop.
 */
export async function renderCatalogThumbnails(
  items: readonly CatalogItem[],
  size = 320,
): Promise<Map<string, string>> {
  const result = new Map<string, string>();
  const renderer = createRenderer(size, size, true);
  if (!renderer) return result;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMappingExposure = 1.1;
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight('#ffffff', '#8aa1b4', 1.5));
  const key = new THREE.DirectionalLight('#ffffff', 2.4);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.bias = -0.0005;
  scene.add(key, key.target);
  const rim = new THREE.DirectionalLight('#9ee7ff', 1.2);
  scene.add(rim);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShadowMaterial({ opacity: 0.18 }));
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);
  const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 2000);

  try {
    for (const item of items) {
      const { model } = buildModel(item);
      model.traverse((n) => {
        if (n instanceof THREE.Mesh) n.castShadow = true;
      });
      scene.add(model);
      const box = new THREE.Box3().setFromObject(model);
      const center = box.getCenter(new THREE.Vector3());
      const radius = Math.max(box.getSize(new THREE.Vector3()).length() / 2, 0.5);
      ground.position.y = box.min.y;
      ground.scale.setScalar(radius * 8);
      const dir =
        item.category === 'fish' ? new THREE.Vector3(0.35, 0.22, 1) : new THREE.Vector3(0.75, 0.55, 1.25);
      const dist = (radius / Math.sin(THREE.MathUtils.degToRad(camera.fov / 2))) * 0.92;
      camera.position.copy(center).add(dir.normalize().multiplyScalar(dist));
      camera.near = dist / 50;
      camera.far = dist * 10;
      camera.updateProjectionMatrix();
      camera.lookAt(center);
      key.position.copy(center).add(new THREE.Vector3(radius * 2, radius * 4, radius * 2.5));
      key.target.position.copy(center);
      const sc = key.shadow.camera;
      sc.left = -radius * 2;
      sc.right = radius * 2;
      sc.top = radius * 2;
      sc.bottom = -radius * 2;
      sc.near = 0.1;
      sc.far = radius * 12;
      sc.updateProjectionMatrix();
      rim.position.copy(center).add(new THREE.Vector3(-radius * 3, radius * 2, -radius * 3));
      renderer.render(scene, camera);
      result.set(item.id, renderer.domElement.toDataURL('image/png'));
      model.removeFromParent();
      disposeObject(model);
      await nextFrame();
    }
  } finally {
    disposeObject(ground);
    release(renderer);
  }
  return result;
}

export type DesignLike = Pick<AquariumDesign, 'tank' | 'background' | 'lighting' | 'items'>;

/**
 * Renders JPEG previews of whole designs (gallery cards, saved designs) off-screen.
 */
export async function renderDesignThumbnails(
  designs: ReadonlyArray<{ key: string; design: DesignLike }>,
  lookup: (catalogId: string) => CatalogItem | undefined,
  width = 480,
  height = 300,
): Promise<Map<string, string>> {
  const result = new Map<string, string>();
  const renderer = createRenderer(width, height, false);
  if (!renderer) return result;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  const camera = new THREE.PerspectiveCamera(36, width / height, 1, 3000);
  try {
    for (const { key, design } of designs) {
      const scene = new THREE.Scene();
      scene.background = new THREE.Color('#0b2236');
      const { tank, lighting } = design;
      scene.add(new THREE.HemisphereLight('#cfe8ff', '#1b2a38', lighting.ambient));
      const sun = new THREE.DirectionalLight(lighting.color, lighting.intensity);
      sun.position.set(tank.width * 0.15, tank.height + 160, tank.depth * 0.6);
      sun.castShadow = true;
      const r = Math.max(tank.width, tank.depth) * 0.75 + 10;
      Object.assign(sun.shadow.camera, { left: -r, right: r, top: r, bottom: -r, near: 10, far: tank.height + 400 });
      sun.shadow.camera.updateProjectionMatrix();
      scene.add(sun, sun.target);
      const tankGroup = buildTank(tank, design.background, { color: lighting.waterColor, opacity: lighting.waterOpacity });
      scene.add(tankGroup);
      const objects = design.items.flatMap((item) => {
        const catalog = lookup(item.catalogId);
        if (!catalog) return [];
        const obj = createItemObject(item, catalog);
        obj.root.position.set(item.position.x, item.position.y, item.position.z);
        obj.root.rotation.set(item.rotation.x, item.rotation.y, item.rotation.z);
        obj.root.scale.set(item.scale.x, item.scale.y, item.scale.z);
        obj.update(1.2, false);
        scene.add(obj.root);
        return [obj];
      });
      const { width: w, height: h, depth: d } = tank;
      const vFov = THREE.MathUtils.degToRad(camera.fov);
      const distV = (h * 1.15) / 2 / Math.tan(vFov / 2);
      const distH = (w * 1.12) / 2 / (Math.tan(vFov / 2) * camera.aspect);
      const dist = Math.max(distV, distH) + d / 2;
      camera.position.set(dist * 0.22, h * 0.55 + dist * 0.08, dist);
      camera.lookAt(0, h * 0.45 - STAND_HEIGHT * 0.05, 0);
      renderer.render(scene, camera);
      result.set(key, renderer.domElement.toDataURL('image/jpeg', 0.8));
      for (const obj of objects) obj.dispose();
      disposeObject(tankGroup);
      await nextFrame();
    }
  } finally {
    release(renderer);
  }
  return result;
}
