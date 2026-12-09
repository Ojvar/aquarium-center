import * as THREE from 'three';
import type { CatalogItem } from '@/types';
import { buildModel } from './objects/ObjectFactory';
import { disposeObject } from './dispose';

/**
 * Renders small transparent PNG previews of catalog items with a single,
 * short-lived WebGL context. Returns an id → data-URL map.
 */
export async function renderCatalogThumbnails(
  items: readonly CatalogItem[],
  size = 144,
): Promise<Map<string, string>> {
  const result = new Map<string, string>();
  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  } catch {
    return result;
  }
  renderer.setSize(size, size);
  renderer.setPixelRatio(1);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight('#ffffff', '#3a4a5a', 1.6));
  const key = new THREE.DirectionalLight('#ffffff', 2.2);
  key.position.set(3, 5, 4);
  scene.add(key);
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 1000);

  try {
    for (const item of items) {
      const { model } = buildModel(item);
      scene.add(model);
      const box = new THREE.Box3().setFromObject(model);
      const center = box.getCenter(new THREE.Vector3());
      const radius = box.getSize(new THREE.Vector3()).length() / 2;
      const dir =
        item.category === 'fish'
          ? new THREE.Vector3(0.35, 0.25, 1)
          : new THREE.Vector3(0.8, 0.7, 1.2);
      const dist = (radius / Math.sin(THREE.MathUtils.degToRad(camera.fov / 2))) * 0.95;
      camera.position.copy(center).add(dir.normalize().multiplyScalar(dist));
      camera.lookAt(center);
      renderer.render(scene, camera);
      result.set(item.id, renderer.domElement.toDataURL('image/png'));
      disposeObject(model);
      // Yield to keep the UI responsive.
      await new Promise<void>((resolve) => setTimeout(resolve, 0));
    }
  } finally {
    renderer.dispose();
    renderer.forceContextLoss();
  }
  return result;
}
